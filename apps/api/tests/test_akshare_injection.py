"""Tests for AKShare injection into TradingAgents dataflows."""

from __future__ import annotations

import datetime

import pandas as pd
import pytest

from services.akshare_dataflows import (
    data_sources_for_ticker,
    get_a_share_analyst_ratings,
    get_a_share_balance_sheet,
    get_a_share_cashflow,
    get_a_share_dividends_splits,
    get_a_share_fundamentals,
    get_a_share_income_statement,
    get_a_share_insider_transactions,
    get_a_share_institutional_holders,
    get_a_share_news,
    get_a_share_short_interest,
    get_a_share_stock_data,
    resolve_a_share_history,
)
from services.akshare_injection import install_akshare_routing


def test_get_a_share_stock_data_formats_csv(monkeypatch):
    def fake_hist(code, start_dt, end_dt):
        return pd.DataFrame(
            {
                "Date": pd.to_datetime(["2026-07-01", "2026-07-02"]),
                "Open": [10.0, 10.5],
                "High": [10.8, 10.9],
                "Low": [9.8, 10.2],
                "Close": [10.2, 10.6],
                "Adj Close": [10.2, 10.6],
                "Volume": [1000.0, 1200.0],
            }
        )

    monkeypatch.setattr("services.akshare_dataflows._ak_hist_dataframe", fake_hist)
    out = get_a_share_stock_data("002463.SZ", "2026-07-01", "2026-07-02")
    assert "AKShare" in out
    assert "002463.SZ" in out
    assert "Open,High,Low,Close" in out


def test_get_a_share_dividends_splits(monkeypatch):
    monkeypatch.setattr(
        "akshare.stock_dividend_cninfo",
        lambda symbol: pd.DataFrame({"公告日期": ["2026-05-08"], "派息": ["0.5"]}),
    )
    monkeypatch.setattr(
        "akshare.stock_history_dividend_detail",
        lambda *args, **kwargs: pd.DataFrame(),
    )
    out = get_a_share_dividends_splits("002463.SZ", "2026-01-01", "2026-12-31")
    assert "dividends" in out
    assert "AKShare" in out


def test_get_a_share_statements(monkeypatch):
    sample = pd.DataFrame({"指标": ["营业收入"], "20240331": [100], "20231231": [90]})
    monkeypatch.setattr("services.akshare_dataflows._cached_profit_sheet", lambda s: sample)
    monkeypatch.setattr("services.akshare_dataflows._cached_balance_sheet", lambda s: sample)
    monkeypatch.setattr("services.akshare_dataflows._cached_cashflow_sheet", lambda s: sample)

    assert "Income statement" in get_a_share_income_statement("002463.SZ")
    assert "Balance sheet" in get_a_share_balance_sheet("002463.SZ")
    assert "Cash flow statement" in get_a_share_cashflow("002463.SZ")


def test_get_a_share_news(monkeypatch):
    monkeypatch.setattr(
        "akshare.stock_news_em",
        lambda symbol: pd.DataFrame(
            {
                "发布时间": ["2026-07-01 10:00:00"],
                "新闻标题": ["公司发布半年报预告"],
                "文章来源": ["东方财富"],
                "新闻链接": ["https://example.com/n1"],
            }
        ),
    )
    out = get_a_share_news("002463.SZ", "2026-07-01", "2026-07-07")
    assert out.startswith("##")
    assert "半年报" in out
    assert "东方财富" in out


def test_get_a_share_holders_and_ratings(monkeypatch):
    monkeypatch.setattr(
        "akshare.stock_main_stock_holder",
        lambda stock: pd.DataFrame({"股东": ["香港中央结算"], "持股": ["10%"]}),
    )
    monkeypatch.setattr(
        "akshare.stock_circulate_stock_holder",
        lambda symbol: pd.DataFrame({"股东": ["某基金"], "持股": ["2%"]}),
    )
    monkeypatch.setattr(
        "akshare.stock_research_report_em",
        lambda symbol: pd.DataFrame({"报告名称": ["买入评级"], "日期": ["2026-07-01"]}),
    )
    holders = get_a_share_institutional_holders("002463.SZ")
    ratings = get_a_share_analyst_ratings("002463.SZ")
    assert "Main stockholders" in holders
    assert "research_reports" in ratings


def test_get_a_share_short_interest_is_explicit_no_data():
    out = get_a_share_short_interest("002463.SZ")
    assert out.startswith("[NO_DATA]")
    assert "short-interest" in out


def test_get_a_share_insider_transactions(monkeypatch):
    monkeypatch.setattr(
        "akshare.stock_shareholder_change_ths",
        lambda symbol: pd.DataFrame({"变动人": ["张三"], "变动股数": ["1000"]}),
    )
    out = get_a_share_insider_transactions("002463.SZ")
    assert "Shareholder / insider changes" in out


def test_resolve_a_share_history(monkeypatch):
    def fake_hist(code, start_dt, end_dt):
        return pd.DataFrame(
            {
                "Date": pd.to_datetime(["2026-07-01"]),
                "Open": [1.0],
                "High": [1.0],
                "Low": [1.0],
                "Close": [1.0],
                "Adj Close": [1.0],
                "Volume": [1.0],
            }
        )

    monkeypatch.setattr("services.akshare_dataflows._ak_hist_dataframe", fake_hist)
    resolved, df, candidates = resolve_a_share_history(
        "000021.SZ",
        datetime.datetime(2026, 7, 7),
    )
    assert resolved == "000021.SZ"
    assert len(df) == 1


def test_get_a_share_fundamentals(monkeypatch):
    monkeypatch.setattr(
        "akshare.stock_individual_info_em",
        lambda symbol: pd.DataFrame({"item": ["股票简称"], "value": ["深科技"]}),
    )
    monkeypatch.setattr(
        "akshare.stock_financial_analysis_indicator_em",
        lambda symbol, indicator: pd.DataFrame({"指标": ["ROE"], "2024": ["12%"]}),
    )
    out = get_a_share_fundamentals("000021.SZ", "2026-07-07")
    assert "深科技" in out


def test_data_sources_for_ticker():
    assert "akshare:news" in data_sources_for_ticker("002463.SZ")
    assert data_sources_for_ticker("AAPL") == ["yfinance", "google_news_rss"]


def test_install_akshare_routing_patches_yfinance(monkeypatch):
    pytest.importorskip("tradingagents")
    import tradingagents.dataflows.yfinance as yf_flow

    if getattr(yf_flow, "_akshare_routing_installed", False):
        pytest.skip("already patched in process")

    called = {"income": False}

    def fake_income(ticker, freq="quarterly", curr_date=None):
        called["income"] = True
        return "ak-income"

    monkeypatch.setattr(
        "services.akshare_dataflows.get_a_share_income_statement",
        fake_income,
    )

    assert install_akshare_routing() is True
    out = yf_flow.get_income_statement("002463.SZ")
    assert called["income"] is True
    assert out == "ak-income"
