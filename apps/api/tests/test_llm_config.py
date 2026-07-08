from services.llm_config import build_trading_config


def test_build_trading_config_quick_preset(tmp_path, monkeypatch):
    monkeypatch.setattr(
        "services.llm_config._DATA_ROOT",
        tmp_path,
    )
    cfg = build_trading_config("job-quick", preset="quick")
    assert cfg.max_debate_rounds == 1
    assert cfg.max_risk_discuss_rounds == 0
    assert cfg.reasoning_effort == "low"
    assert cfg.deep_think_llm == cfg.quick_think_llm


def test_build_trading_config_deep_preset(tmp_path, monkeypatch):
    monkeypatch.setattr(
        "services.llm_config._DATA_ROOT",
        tmp_path,
    )
    cfg = build_trading_config("job-deep", preset="deep")
    assert cfg.max_debate_rounds >= 2
    assert cfg.max_risk_discuss_rounds >= 2
    assert cfg.reasoning_effort == "high"
