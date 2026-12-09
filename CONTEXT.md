# CONTEXT — Information Scarcity & Credit Risk (handover, 8 Dec 2026)

Paste or upload this file first in a new chat. It summarises everything decided and found so far, up to the final run (v4.1) and the submission-ready manuscript.

## 1. Who and what

- **Researcher:** Md. Sakib Hasan (Dhaka), working with supervisors; target is a Q1 journal. Best fit: **Decision Support Systems**; alternative: **Financial Innovation** (inclusion framing). Others considered: Expert Systems with Applications (only if the method clearly wins), International Review of Financial Analysis, EJOR (stretch).
- **Working preferences:** Google Colab free tier (12 GB RAM, T4 GPU); notebooks with numbered cells (`# Cell N`) and a short description above each; every expensive step cached to Drive; minimal RAM; simple code; when code changes, deliver only the changed files and say which folder they go in. Plain, short English in all writing.

## 2. Research framing

Not "more data gives higher AUC" (already shown by Hlongwane et al. 2024, PLOS ONE, same data: 0.794 vs 0.751). Instead: **how many creditworthy applicants are rejected only because information is missing, who are they, and when should a lender buy more information?**

| RQ | Question |
|---|---|
| RQ1 | Value of each information source (exact Shapley over all 16 source combinations), for AUC and for approvals |
| RQ2 | Avoidable exclusion (AE): good borrowers rejected with limited info but approved with full info at the same bad rate; who loses, at the same true risk |
| RQ3 | Does masking (hiding data from thick-file applicants) reproduce real thin-file applicants? |
| RQ4 | Does a conformal bad-rate guarantee hold inside groups (pooled vs Mondrian)? |
| RQ5 | Information buying: for whom to buy the external score / bureau report, at a fixed bad rate and net of cost |

**Sources:** APP (form, always) · EXT (external scores) · BUR (bureau) · PREV (earlier applications with the lender) · BEH (repayment behaviour). **Tiers:** A0 = APP · A+ = APP+EXT · B = APP+PREV · C = APP+BUR+PREV+BEH · Full = all.
**Cohorts:** thick (bureau + earlier applications), partial (one), natural thin (neither).

## 3. Data

| Dataset | Drive folder | Design | Notes |
|---|---|---|---|
| Home Credit Default Risk (2018) | `My Drive/Home Credit Default Risk` | stratified 5-fold OOF; OOF set split 50/50 into calibration / test | 307,507 applicants, 8.07% bad. Natural thin cohort only 2,470 (180 bad), so partial cohorts used for RQ3 |
| Home Credit CRMS (2024) | `My Drive/Home Credit CRMS` | out-of-time: train first 60% of weeks, calibrate next 20%, test last 20% | 35% sample = 534,331 cases, 3.12% bad; natural thin 26,909 (700 bad). Column-level source mapping + leak check (14 columns moved out of APP). Test weeks default less than calibration weeks (2.7% vs 3.85%) |

Labels exist only for approved loans (stated limitation). Home Credit label = "payment difficulty", not 90 DPD.

## 4. Code (final = v4.1)

- `notebooks/01_home_credit_default_risk.ipynb` (30 code cells) and `notebooks/02_crms_replication.ipynb` (26 code cells). Same pipeline after data engineering.
- Caches: Home Credit `_cache/`; CRMS table summaries `_cache_v4/`, features/models/results `_cache_v41/`. Outputs `results_v41.xlsx` (copies in `results/`).
- Key pieces: XGBoost GPU per information set; isotonic calibration; cross-fitted calibration inside the calibration set (`iso_cf`); AE with bootstrap CIs; exact Shapley; same-risk incidence (10 bands of full-info PD); size-matched masking on calibration+test halves; conformal selection (BH) pooled vs Mondrian with bootstrap CI on realised bad rate; buying policies on **one calibrated PD scale with one cutoff** (random, near-cutoff, EVI); information ladder; cost sensitivity; 3 seeds; `goods_at_target` (goods approved at exactly the target bad rate on test).
- EVI = E[max(0, 1 − (1+λ)·PD_after) | form] − max(0, 1 − (1+λ)·PD_now), λ = (1 − t)/t, predicted with a HistGradientBoosting regressor, cross-fitted.

## 5. Final results (v4.1)

| Result | Home Credit | CRMS |
|---|---|---|
| AUC A0 / A+ / B / C / Full | 0.712 / 0.764 / 0.727 / 0.764 / 0.787 | 0.717 / 0.724 / 0.799 / 0.834 / 0.836 |
| Shapley share of AUC gain EXT / BUR / BEH / PREV | 47.5 / 22.4 / 20.2 / 9.9% | 2.9 / 45.5 / 25.5 / 26.1% |
| AE of A0 at strict / middle / loose target | 35.5 / 16.1 / 3.5% (seeds: 16.2 ± 0.1 at 5%) | 37.7 / 17.6 / 3.1% |
| Goods approved at 5%: A0 / LR scorecard / XGB Full | 74.9 / 85.4 / 88.4% (info 13.5 pts vs model 3.0) | LR AUC 0.802 vs XGB 0.844 (test weeks) |
| Same-risk AE, under 25 vs over 50 (seeds) | 26.8 ± 1.2 vs 8.6 ± 0.2%; with history 7.5 vs 4.5% | 36.4 ± 1.1 vs 9.6 ± 0.3%; with history 1.3 vs 2.1% |
| Gender (same risk) | men 20.5 vs women 13.6% | 18.7 vs 17.0% |
| Masking, no bureau | default 10.3 vs 7.8%; ECE 0.0071 vs 0.0025 (p < 0.005) | AUC 0.744 vs 0.805 (p = 0.01); ECE 0.019 vs 0.007 (p < 0.005) |
| Masking, natural thin | AUC 0.770 vs 0.709 (masking understates) | within noise |
| Pooled guarantee breaks | under 25: 7.4%, partial: 5.5% (target 5%) | under 25: 3.78% (target 2.41%) |
| Mondrian by information pattern | partial back to 5.1% (cost 3.5 pts approvals) | — (drift) |
| Buying full info, gap closed at 20% queried (exact bad rate) EVI / near / random | 52.1 / 50.1 / 25.9%; robustness 52.1 vs 51.1% (tie) | 63.1 / 49.4 / 48.0%; robustness 63.6 vs 51.3% (5/5) |
| Best net value per 1,000 | near-cutoff 601 (~60% queried) vs all 581 vs none 540 | EVI 796 vs near 793 |
| Ladder | 85.9% goods at spend 0.014 vs ~81.8% direct; best net 613 vs 601 | no gain |
| Benchmark-grade model | AUC 0.795 (3rd behind 0.8027 and 0.798; above Hlongwane 0.7936) | — |
| Mimicry (defaulters approved) | A0 45.4 → 60.1%; Full 52.1 → 61.0% | — |

Negative results (do not revive without a new idea): instinct layer as veto or features; expert panel / voting conformal rules; adversarial retraining; consistency features; calibration per information pattern (no effect).

## 6. Status

- Manuscript done: `paper/main.tex` + PDF (21 pages, Times, journal format, 8 figures, 11 tables, 32 references). Author names left blank on purpose.
- Website done: `website/` (static, Tailwind, interactive explorer from real results).
- **Before submission:** fill authors/affiliations/funding/contributions/AI statement; verify every reference (volumes/pages; initials for Yang & Vasistha 2026); add repository link; reformat to the chosen journal template; write cover letter.
- **Optional improvements:** larger CRMS sample; drop latest weeks to reduce drift; real query prices.

## 7. Key references

Hlongwane, Ramaboa & Mongwe 2024 (PLOS ONE 19(5) e0303566) · Blattner & Nelson 2021 (How Costly is Noise?, arXiv 2105.07554) · Chioda, Gertler, Higgins & Medina 2024 (NBER w33208) · Kozodoi et al. 2025 (EJOR 324(2) 616–628) · Kozodoi, Jacob & Lessmann 2022 (EJOR) · Jin & Candès 2023 (JMLR 24(244)) · Covert, Lundberg & Lee 2020 (SAGE) · Lessmann et al. 2015 (EJOR) · Yang & Vasistha 2026 (arXiv 2601.14633) · Montoya et al. 2018 and Herman et al. 2024 (Kaggle datasets).
