"""AKShare-backed dataflows matching TradingAgents yfinance string formats."""

from __future__ import annotations

import datetime
import logging
from functools import lru_cache
from io import StringIO
from io import StringIO
from typing import Any

import pandas as pd

from services.market_akshare import _to_ak_code, is_a_share
from services.ticker import normalize_ticker

logger = logging.getLogger(__name__)

_AKSHARE_SOURCE = "# Data source: AKShare (A-share)\n"
_QUARTERLY_LAG_DAYS = 45
_ANNUAL_LAG_DAYS = 90
_MAX_STATEMENT_ROWS = 50
_MAX_NEWS_ITEMS = 30


def _to_ak_em_symbol(resolved: str) -> str:
    code = _to_ak_code(resolved)
    upper = resolved.upper()
    if upper.endswith(".SS"):
        return f"SH{code}"
    if upper.endswith(".SZ"):
        return f"SZ{code}"
    return code


def _normalize_freq(freq: str) -> str:
    value = freq.lower().strip()
    if value not in ("quarterly", "annual"):
        raise ValueError("freq must be either 'quarterly' or 'annual'.")
    return value


def _statement_cutoff(curr_date: str | None, freq: str) -> pd.Timestamp | None:
    if not curr_date:
        return None
    as_of = pd.Timestamp(curr_date)
    lag = _QUARTERLY_LAG_DAYS if _normalize_freq(freq) == "quarterly" else _ANNUAL_LAG_DAYS
    return as_of - pd.Timedelta(days=lag)


def _filter_report_columns(df: pd.DataFrame, curr_date: str | None, freq: str) -> pd.DataFrame:
    if df.empty:
        return df
    cutoff = _statement_cutoff(curr_date, freq)
    if cutoff is None or len(df.columns) <= 1:
        return df

    keep = [df.columns[0]]
    for col in df.columns[1:]:
        parsed = pd.to_datetime(str(col), errors="coerce")
        if pd.isna(parsed) or pd.Timestamp(parsed) <= cutoff:
            keep.append(col)
    if len(keep) <= 1:
        keep = list(df.columns[: min(5, len(df.columns))])
    return df[keep]


def _format_statement_report(
    title: str,
    ticker: str,
    freq: str,
    curr_date: str | None,
    df: pd.DataFrame,
) -> str:
    resolved = normalize_ticker(ticker)
    filtered = _filter_report_columns(df, curr_date, freq).head(_MAX_STATEMENT_ROWS)
    if filtered.empty:
        return f"[NO_DATA] No AKShare {title} for {resolved}"

    header = (
        f"# {title} for {resolved}\n"
        f"# Frequency: {freq}\n"
        f"# Reporting currency: CNY\n"
    )
    if curr_date:
        cutoff = _statement_cutoff(curr_date, freq)
        header += f"# As-of filter: curr_date={curr_date}"
        if cutoff is not None:
            header += f", latest_period_end<={cutoff.strftime('%Y-%m-%d')}"
        header += "\n"
    header += f"# Data retrieved on: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n"
    header += _AKSHARE_SOURCE + "\n"
    return header + filtered.to_csv(index=False)


@lru_cache(maxsize=128)
def _cached_profit_sheet(em_symbol: str) -> pd.DataFrame:
    import akshare as ak

    return ak.stock_profit_sheet_by_report_em(symbol=em_symbol)


@lru_cache(maxsize=128)
def _cached_balance_sheet(em_symbol: str) -> pd.DataFrame:
    import akshare as ak

    return ak.stock_balance_sheet_by_report_em(symbol=em_symbol)


@lru_cache(maxsize=128)
def _cached_cashflow_sheet(em_symbol: str) -> pd.DataFrame:
    import akshare as ak

    return ak.stock_cash_flow_sheet_by_report_em(symbol=em_symbol)


def get_a_share_income_statement(
    ticker: str,
    freq: str = "quarterly",
    curr_date: str | None = None,
) -> str:
    resolved = normalize_ticker(ticker)
    em_symbol = _to_ak_em_symbol(resolved)
    try:
        df = _cached_profit_sheet(em_symbol)
    except Exception as exc:
        logger.debug("AKShare income statement failed for %s", resolved, exc_info=True)
        return f"[TOOL_ERROR] AKShare income statement failed for {resolved}: {exc}"
    return _format_statement_report("Income statement", resolved, freq, curr_date, df)


def get_a_share_balance_sheet(
    ticker: str,
    freq: str = "quarterly",
    curr_date: str | None = None,
) -> str:
    resolved = normalize_ticker(ticker)
    em_symbol = _to_ak_em_symbol(resolved)
    try:
        df = _cached_balance_sheet(em_symbol)
    except Exception as exc:
        logger.debug("AKShare balance sheet failed for %s", resolved, exc_info=True)
        return f"[TOOL_ERROR] AKShare balance sheet failed for {resolved}: {exc}"
    return _format_statement_report("Balance sheet", resolved, freq, curr_date, df)


def get_a_share_cashflow(
    ticker: str,
    freq: str = "quarterly",
    curr_date: str | None = None,
) -> str:
    resolved = normalize_ticker(ticker)
    em_symbol = _to_ak_em_symbol(resolved)
    try:
        df = _cached_cashflow_sheet(em_symbol)
    except Exception as exc:
        logger.debug("AKShare cashflow failed for %s", resolved, exc_info=True)
        return f"[TOOL_ERROR] AKShare cashflow failed for {resolved}: {exc}"
    return _format_statement_report("Cash flow statement", resolved, freq, curr_date, df)


def get_a_share_news(ticker: str, start_date: str, end_date: str) -> str:
    import akshare as ak

    start_dt, end_dt = _parse_range(start_date, end_date)
    resolved = normalize_ticker(ticker)
    code = _to_ak_code(resolved)

    try:
        df = ak.stock_news_em(symbol=code)
    except Exception as exc:
        logger.debug("AKShare stock_news_em failed for %s", resolved, exc_info=True)
        return f"[TOOL_ERROR] AKShare news failed for {resolved}: {exc}"

    if df is None or df.empty:
        return f"[NO_DATA] No AKShare news for {resolved} between {start_date} and {end_date}"

    title_col = next((c for c in df.columns if "标题" in str(c)), None)
    time_col = next((c for c in df.columns if "时间" in str(c)), None)
    source_col = next((c for c in df.columns if "来源" in str(c)), None)
    link_col = next((c for c in df.columns if "链接" in str(c)), None)

    lines = [
        f"## AKShare news for {resolved} from {start_date} to {end_date}",
        _AKSHARE_SOURCE.strip(),
        "",
    ]
    kept = 0
    for _, row in df.iterrows():
        pub_raw = row.get(time_col) if time_col else None
        pub_dt = pd.to_datetime(pub_raw, errors="coerce")
        if pd.isna(pub_dt):
            continue
        if not (start_dt <= pub_dt.to_pydatetime() <= end_dt + datetime.timedelta(days=1)):
            continue
        title = str(row.get(title_col, "(no title)"))
        publisher = str(row.get(source_col, "东方财富"))
        link = str(row.get(link_col, "")) if link_col else ""
        lines.append(f"### {title} (source: {publisher})")
        lines.append(f"Published: {pub_dt.strftime('%Y-%m-%d %H:%M:%S')}")
        if link and link != "nan":
            lines.append(f"Link: {link}")
        lines.append("")
        kept += 1
        if kept >= _MAX_NEWS_ITEMS:
            break

    if kept == 0:
        return f"[NO_DATA] No AKShare news for {resolved} between {start_date} and {end_date}"
    return "\n".join(lines)


def get_a_share_institutional_holders(ticker: str, curr_date: str | None = None) -> str:
    import akshare as ak

    resolved = normalize_ticker(ticker)
    code = _to_ak_code(resolved)
    as_of = curr_date or datetime.date.today().isoformat()
    pieces = [
        f"# Institutional and major holders for {resolved}",
        f"# As-of date: {as_of}",
        _AKSHARE_SOURCE.strip(),
    ]
    found = False

    for label, fetch in (
        ("Main stockholders", lambda: ak.stock_main_stock_holder(stock=code)),
        ("Circulating stockholders", lambda: ak.stock_circulate_stock_holder(symbol=code)),
    ):
        try:
            df = fetch()
            if df is not None and not df.empty:
                found = True
                pieces.append(f"\n## {label}")
                pieces.append(df.head(20).to_csv(index=False))
        except Exception:
            logger.debug("AKShare holders failed for %s/%s", resolved, label, exc_info=True)

    if not found:
        return f"[NO_DATA] No AKShare holder data for {resolved}"
    return "\n".join(pieces)


def get_a_share_analyst_ratings(ticker: str, curr_date: str | None = None) -> str:
    import akshare as ak

    resolved = normalize_ticker(ticker)
    code = _to_ak_code(resolved)
    as_of = curr_date or datetime.date.today().isoformat()
    try:
        df = ak.stock_research_report_em(symbol=code)
    except Exception as exc:
        logger.debug("AKShare research reports failed for %s", resolved, exc_info=True)
        return f"[TOOL_ERROR] AKShare analyst reports failed for {resolved}: {exc}"

    if df is None or df.empty:
        return f"[NO_DATA] No AKShare research reports for {resolved}"

    return "\n".join(
        [
            f"# Analyst research reports for {resolved}",
            f"# As-of date: {as_of}",
            _AKSHARE_SOURCE.strip(),
            "",
            "## research_reports",
            df.head(20).to_csv(index=False),
        ]
    )


def get_a_share_short_interest(ticker: str, curr_date: str | None = None) -> str:
    resolved = normalize_ticker(ticker)
    return (
        f"[NO_DATA] A-share symbol '{resolved}' has no short-interest / days-to-cover "
        "dataset in AKShare; skip short-side positioning for this market."
    )


def get_a_share_insider_transactions(ticker: str, curr_date: str | None = None) -> str:
    import akshare as ak

    resolved = normalize_ticker(ticker)
    code = _to_ak_code(resolved)
    as_of = curr_date or datetime.date.today().isoformat()
    try:
        df = ak.stock_shareholder_change_ths(symbol=code)
    except Exception as exc:
        logger.debug("AKShare shareholder change failed for %s", resolved, exc_info=True)
        return f"[TOOL_ERROR] AKShare insider change failed for {resolved}: {exc}"

    if df is None or df.empty:
        return f"[NO_DATA] No AKShare shareholder change data for {resolved}"
    return "\n".join(
        [
            f"# Shareholder / insider changes for {resolved}",
            f"# As-of date: {as_of}",
            _AKSHARE_SOURCE.strip(),
            "",
            df.head(30).to_csv(index=False),
        ]
    )


def data_sources_for_ticker(ticker: str) -> list[str]:
    if not is_a_share(ticker):
        return ["yfinance", "google_news_rss"]
    return [
        "akshare:market",
        "akshare:dividends",
        "akshare:fundamentals",
        "akshare:statements",
        "akshare:news",
        "akshare:holders",
    ]


def _parse_range(start_date: str, end_date: str) -> tuple[datetime.datetime, datetime.datetime]:
    start = datetime.datetime.strptime(start_date, "%Y-%m-%d")
    end = datetime.datetime.strptime(end_date, "%Y-%m-%d")
    if start > end:
        raise ValueError(f"start_date must be on or before end_date: {start_date} > {end_date}")
    return start, end


def _ak_hist_dataframe(code: str, start_dt: datetime.datetime, end_dt: datetime.datetime) -> pd.DataFrame:
    import akshare as ak

    df = ak.stock_zh_a_hist(
        symbol=code,
        period="daily",
        start_date=start_dt.strftime("%Y%m%d"),
        end_date=end_dt.strftime("%Y%m%d"),
        adjust="qfq",
    )
    if df is None or df.empty:
        return pd.DataFrame()

    out = pd.DataFrame(
        {
            "Date": pd.to_datetime(df["日期"]),
            "Open": df["开盘"].astype(float).round(2),
            "High": df["最高"].astype(float).round(2),
            "Low": df["最低"].astype(float).round(2),
            "Close": df["收盘"].astype(float).round(2),
            "Adj Close": df["收盘"].astype(float).round(2),
            "Volume": df["成交量"].astype(float),
        }
    )
    return out


def resolve_a_share_history(
    symbol: str,
    curr_date_dt: datetime.datetime,
) -> tuple[str, pd.DataFrame, list[str]]:
    """Return yfinance-compatible OHLCV history for A-share symbols."""
    resolved = normalize_ticker(symbol)
    code = _to_ak_code(resolved)
    download_end = curr_date_dt + datetime.timedelta(days=1)
    start_dt = (pd.Timestamp(curr_date_dt) - pd.DateOffset(years=15)).to_pydatetime()

    df = _ak_hist_dataframe(code, start_dt, download_end)
    if df.empty:
        raise ValueError(f"No AKShare market data found for symbol '{resolved}'.")

    return resolved, df, [resolved]


def get_a_share_stock_data(symbol: str, start_date: str, end_date: str) -> str:
    start_dt, end_dt = _parse_range(start_date, end_date)
    resolved = normalize_ticker(symbol)
    code = _to_ak_code(resolved)
    df = _ak_hist_dataframe(code, start_dt, end_dt)
    if df.empty:
        return (
            f"[NO_DATA] No AKShare data found for symbol '{resolved}' "
            f"between {start_date} and {end_date}"
        )

    sliced = df.copy()
    sliced["Date"] = pd.to_datetime(sliced["Date"])
    mask = (sliced["Date"] >= pd.Timestamp(start_dt)) & (sliced["Date"] <= pd.Timestamp(end_dt))
    sliced = sliced.loc[mask].copy()
    if sliced.empty:
        return (
            f"[NO_DATA] No AKShare data found for symbol '{resolved}' "
            f"between {start_date} and {end_date}"
        )

    sliced["Date"] = sliced["Date"].dt.strftime("%Y-%m-%d")
    csv_string = sliced.to_csv(index=False)
    header = (
        f"# Stock data for {resolved} from {start_date} to {end_date}\n"
        f"# Total records: {len(sliced)}\n"
        "# Note: OHLC values are forward-adjusted (qfq) via AKShare.\n"
        f"# Data retrieved on: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n"
        f"{_AKSHARE_SOURCE}\n"
    )
    return header + csv_string


def get_a_share_dividends_splits(ticker: str, start_date: str, end_date: str) -> str:
    import akshare as ak

    start_dt, end_dt = _parse_range(start_date, end_date)
    resolved = normalize_ticker(ticker)
    code = _to_ak_code(resolved)

    pieces: list[str] = [
        f"# Dividends and splits for {resolved} from {start_date} to {end_date}",
        f"# Data retrieved on: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        _AKSHARE_SOURCE.strip(),
    ]
    found_any = False

    try:
        div_df = ak.stock_dividend_cninfo(symbol=code)
        if div_df is not None and not div_df.empty:
            date_col = next((c for c in div_df.columns if "日期" in str(c)), div_df.columns[0])
            filtered = _filter_df_by_date_column(div_df, date_col, start_dt, end_dt)
            if not filtered.empty:
                found_any = True
                pieces.append("\n## dividends")
                pieces.append(filtered.to_csv(index=False))
    except Exception:
        logger.debug("AKShare stock_dividend_cninfo failed for %s", resolved, exc_info=True)

    for indicator in ("送转", "分红"):
        try:
            detail_df = ak.stock_history_dividend_detail(symbol=code, indicator=indicator)
            if detail_df is None or detail_df.empty:
                continue
            date_col = next((c for c in detail_df.columns if "日期" in str(c)), detail_df.columns[0])
            filtered = _filter_df_by_date_column(detail_df, date_col, start_dt, end_dt)
            if filtered.empty:
                continue
            found_any = True
            label = "splits" if indicator == "送转" else "dividends_detail"
            pieces.append(f"\n## {label}")
            pieces.append(filtered.to_csv(index=False))
        except Exception:
            logger.debug("AKShare dividend detail failed for %s/%s", resolved, indicator, exc_info=True)

    if not found_any:
        return (
            f"[NO_DATA] No AKShare dividends or splits for {resolved} "
            f"between {start_date} and {end_date}"
        )
    return "\n".join(pieces)


def get_a_share_fundamentals(ticker: str, curr_date: str | None = None) -> str:
    import akshare as ak

    resolved = normalize_ticker(ticker)
    code = _to_ak_code(resolved)
    as_of = curr_date or datetime.date.today().isoformat()

    lines = [
        f"# Fundamentals overview for {resolved}",
        f"# As-of date: {as_of}",
        _AKSHARE_SOURCE.strip(),
        "",
    ]

    try:
        info = ak.stock_individual_info_em(symbol=code)
        if info is not None and not info.empty:
            lines.append("## Company profile (AKShare)")
            for _, row in info.iterrows():
                lines.append(f"- {row['item']}: {row['value']}")
            lines.append("")
    except Exception:
        logger.debug("AKShare stock_individual_info_em failed for %s", resolved, exc_info=True)

    try:
        indicator_df = ak.stock_financial_analysis_indicator_em(symbol=resolved, indicator="主要指标")
        if indicator_df is not None and not indicator_df.empty:
            lines.append("## Key financial indicators (AKShare)")
            lines.append(indicator_df.head(12).to_csv(index=False))
            lines.append("")
    except Exception:
        logger.debug("AKShare financial indicators failed for %s", resolved, exc_info=True)

    if len(lines) <= 4:
        return f"[NO_DATA] No AKShare fundamentals found for symbol '{resolved}'"

    return "\n".join(lines)


def _filter_df_by_date_column(
    df: pd.DataFrame,
    date_col: str,
    start_dt: datetime.datetime,
    end_dt: datetime.datetime,
) -> pd.DataFrame:
    work = df.copy()
    work["_parsed_date"] = pd.to_datetime(work[date_col], errors="coerce")
    mask = (work["_parsed_date"] >= pd.Timestamp(start_dt)) & (
        work["_parsed_date"] <= pd.Timestamp(end_dt)
    )
    return work.loc[mask].drop(columns=["_parsed_date"])


def dataframe_to_yfinance_cache_csv(df: pd.DataFrame) -> str:
    out = df.copy()
    if "Date" in out.columns:
        out["Date"] = pd.to_datetime(out["Date"]).dt.strftime("%Y-%m-%d")
    return out.to_csv(index=False)


def yfinance_cache_csv_to_dataframe(content: str) -> pd.DataFrame:
    return pd.read_csv(StringIO(content), parse_dates=["Date"])
