"""Unit tests for hard-filter ID preservation in LLM merge (no OpenRouter call)."""

from app.explain import merge_llm_output
from app.schemas import CandidateIn


def _cand(pid: str, score: int = 50) -> CandidateIn:
    return CandidateIn(
        propertyId=pid,
        code=pid,
        title=f"t-{pid}",
        score=score,
        reasons=["محله مطابق"],
    )


def test_merge_preserves_id_set_and_allows_reorder():
    allowed = {
        "a": _cand("a", 90),
        "b": _cand("b", 80),
        "c": _cand("c", 70),
    }
    parsed = {
        "candidates": [
            {"propertyId": "c", "reasons": ["نزدیک بودجه"], "cautions": ["لب مرز"]},
            {"propertyId": "a", "reasons": ["محله عالی"]},
            {"propertyId": "EXTRA", "reasons": ["should drop"]},
            {"propertyId": "b", "reasons": []},
        ]
    }
    out = merge_llm_output(allowed, parsed)
    ids = [x.propertyId for x in out]
    assert set(ids) == {"a", "b", "c"}
    assert ids[0] == "c"
    assert ids[1] == "a"
    by = {x.propertyId: x for x in out}
    assert by["c"].cautions == ["لب مرز"]
    assert by["b"].reasons == ["محله مطابق"]  # fallback to rules reasons


def test_merge_fills_missing_ids():
    allowed = {"x": _cand("x"), "y": _cand("y")}
    parsed = {"candidates": [{"propertyId": "y", "reasons": ["ok"]}]}
    out = merge_llm_output(allowed, parsed)
    assert [x.propertyId for x in out] == ["y", "x"]


def test_merge_empty_llm_keeps_full_set():
    allowed = {"a": _cand("a"), "b": _cand("b")}
    out = merge_llm_output(allowed, {"candidates": []})
    assert {x.propertyId for x in out} == {"a", "b"}


def test_merge_nullish_parsed_keeps_full_set():
    allowed = {"a": _cand("a"), "b": _cand("b")}
    assert {x.propertyId for x in merge_llm_output(allowed, {})} == {"a", "b"}
    assert {x.propertyId for x in merge_llm_output(allowed, None)} == {"a", "b"}
