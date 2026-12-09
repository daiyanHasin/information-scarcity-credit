# Information Scarcity & Credit Risk — Feasibility, Novelty and Research Plan

Dec 1, 2026&#32;

## 1. Executive summary

**Verdict: feasible and worth doing, but not Q1-ready as written.** The A/B/C design ("more information gives a better AUC") has already been run on the same dataset. [Hlongwane et al. (2024, PLOS ONE)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11108212/) compared full vs. alternative-excluded feature sets on Home Credit and found an AUC drop from 0.794 to 0.751. They did not measure calibration, thin-file subgroups, fairness or approval outcomes. That gap is our opening.

**Reframed question.** Not "does more data help?" but: *how many creditworthy applicants are rejected only because the lender lacks information, who are they, which information source would have saved them, and can a scarcity-aware decision system recover them without raising portfolio risk?*

**Proposed novelty, in one sentence:** a decision-level measure of *avoidable exclusion* caused by information scarcity, decomposed by information source (Shapley value of information) and by borrower group, validated on naturally thin-file borrowers, not only on simulated masking, and replicated over time on a second Home Credit dataset.

**What makes it publishable:**

1. **Economic outcome, not AUC.** Approval rate, good borrowers wrongly rejected and expected profit at a fixed portfolio bad rate, per information tier.
2. **Simulated vs. natural scarcity.** Hiding bureau data from thick-file borrowers is not the same as being thin-file. We measure both and test whether the simulation is a valid proxy (no prior work checks this on Home Credit).
3. **Who pays.** Incidence of avoidable exclusion by age, gender and income type, echoing the US mortgage finding of [Blattner & Nelson](https://www.gsb.stanford.edu/faculty-research/working-papers/how-costly-noise-data-disparities-consumer-credit) in an emerging-market consumer-finance setting.
4. **A model-agnostic fix.** Source-dropout training + tier-conditional calibration + an approve / reject / refer-for-more-information rule. It works on top of LightGBM, so it does not depend on beating LightGBM (the trap in the fraud paper).
5. **Replication.** Home Credit *Credit Risk Model Stability* (2024, \~1.5M cases, weekly time index) for a temporal test.

**Biggest risk:** the naturally thin-file cohort (no bureau and no prior Home Credit history) may be small. Notebook N0 (Section 7) measures it on day one; Section 8 gives the fallback.

## 2. Feasibility check

**The data supports the study; three design traps must be fixed first.** Kaggle and Hugging Face are blocked from my workspace, so I could not load the files here. Row counts below are from the competition's data description and public EDA; coverage shares are approximate. Notebook **N0** (Section 7) recomputes every number on your Colab in about 10 minutes.

| Table | Rows (approx.) | Information source it represents | Proposed tier |
| --- | --- | --- | --- |
| application\_train | 307,511 × 122 cols; 24,825 defaults (8.07%) | Applicant form: income, loan, family, job, housing, documents | APP (always present) |
| application\_train: EXT\_SOURCE\_1/2/3 | 3 columns, partly missing | Scores from external data providers, the strongest predictors in most Kaggle solutions | EXT (its own tier) |
| application\_train: AMT\_REQ\_CREDIT\_BUREAU\_\* | 6 columns | Bureau enquiry counts | BUR |
| bureau + bureau\_balance | \~1.7M + \~27M | Loans at other institutions and their monthly status | BUR |
| previous\_application | \~1.67M | Earlier applications to Home Credit, incl. refused ones | PREV |
| installments\_payments, POS\_CASH\_balance, credit\_card\_balance | \~13.6M, \~10M, \~3.8M | Repayment behaviour on earlier Home Credit loans | BEH |

Source for 307,511 / 24,825: [arXiv:2401.07234, dataset section](https://arxiv.org/pdf/2401.07234). Hlongwane et al. report about 30% of customers outside the bureau; public EDA suggests closer to 14%. N0 settles this.

### Is the A/B/C design realisable?

Yes, every tier can be built, but as written it has three flaws:

1. **Group A is not information-poor.** EXT\_SOURCE\_1–3 sit in the application table but are external credit scores. Keeping them in A makes A nearly as strong as C and hides the effect. A must be split into A0 (form only) and A+ (form + external score).
2. **B and C mix internal and external history.** Previous Home Credit loans are the lender's *own* data; bureau data comes from *other* lenders. These have different costs and different inclusion meaning. Use five sources (APP, EXT, BUR, PREV, BEH) and the full 16-subset lattice, with A/B/C kept as named points on it.
3. **Masking ≠ thin file.** Hiding bureau data from a thick-file borrower simulates scarcity on the wrong population. The naturally thin cohort (no BUR, no PREV) must be analysed separately.

### Practical feasibility

- **Compute:** \~2.5 GB CSV. With Polars and dtype downcasting it fits Colab free RAM (12.7 GB). 16 subsets × 5 folds × LightGBM ≈ 80 CPU fits, roughly 2–3 hours, cacheable to Drive.
- **Labels:** only for granted loans, so true exclusion of rejected applicants cannot be observed. We measure *counterfactual* exclusion inside the accepted population and state this limitation (Section 4).
- **Time:** this dataset has no application date, so splits are stratified random. The 2024 [Credit Risk Model Stability](https://erdosinstitute.org/_files/ugd/cfa4f1_d40a575c4123496087d3aa78018431c6.pdf) data adds WEEK\_NUM, \~3.1% defaults and internal/external tables. It is the temporal replication set.
- **Key unknown:** size of the natural thin cohort. Needed: at least \~5,000 applicants and \~400 defaults for stable subgroup AUC and calibration with bootstrap intervals.

## 3. Literature review (16 works, 2021–2026)

**The field has shown that alternative data raises accuracy; nobody has measured, on public data, how much exclusion information scarcity causes, for whom, and whether simulated scarcity matches real thin files.** Newest first within each group.

| # | Work | What it does | Gap we exploit |
| --- | --- | --- | --- |
|  | **A. Information scarcity and inclusion (economics)** |  |  |
| 1 | [Blumenstock, Chioda, Gertler, Higgins, Medina (2026; NBER WP 33208, 2024)](https://www.nber.org/papers/w33208) | Mexican fintech: app-transaction data predicts default for borrowers with no credit history; gender-segmented models improve fairness; profit models ≈ default models | Proprietary data; no source-level decomposition |
| 2 | [CFPB credit-invisibles update (2025)](https://files.consumerfinance.gov/f/documents/cfpb_update-credit-invisibles-estimate_2025-06.pdf) | Re-estimates US adults without a scoreable record | Motivation only |
| 3 | [Blattner & Nelson, *How Costly is Noise?* (2021, Stanford GSB WP)](https://www.gsb.stanford.edu/faculty-research/working-papers/how-costly-noise-data-disparities-consumer-credit) | Scores are noisier for under-served groups because of thin files, not model fit; equalising precision halves approval disparities | US mortgages, structural model; not reproducible on open data |
| 4 | [Di Maggio & Ratnadiwakara, *Invisible Primes* (2023)](https://haas.berkeley.edu/wp-content/uploads/03.-Dimuthu-Ratnadiwakara.pdf) | Fintech alternative data identifies creditworthy borrowers that scores miss | Lender-level, no ML method |
|  | **B. Alternative data and Home Credit studies (ML)** |  |  |
| 5 | [Yang & Vasistha (2026, arXiv 2601.14633)](https://arxiv.org/html/2601.14633v1) | Heterogeneous GNN on Home Credit; GNN embeddings + LightGBM AUC 0.782 vs 0.769 | Random CV, no calibration results, no thin-file subgroup |
| 6 | [Denknalbant et al. (2025, arXiv 2512.12783)](https://arxiv.org/pdf/2512.12783v3) | Synthetic Istanbul dataset with no bureau data; benchmarks models on non-financial features | Synthetic; no comparison with bureau-rich borrowers |
| 7 | [Sunagatullin & Bahrami (2025, JRFM)](https://www.mdpi.com/1911-8074/18/11/615) | Modular, interpretable scoring for heterogeneous borrower data | Architecture only; no scarcity cost |
| 8 | [Hlongwane, Ramaboa & Mongwe (2024, PLOS ONE)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11108212/) | **Closest prior work.** Home Credit; full vs. without 22 "alternative" features: LightGBM AUC 0.794 vs 0.751 | No calibration, thin-file, fairness or approval analysis; groups not source-defined; EXT\_SOURCE counted as alternative |
|  | **C. Sampling bias and reject inference** |  |  |
| 9 | [Ribeiro & Raimundo, CI-EX (ICLR 2026)](https://iclr.cc/virtual/2026/10016524) | Semi-supervised reject inference balancing accuracy and inclusion of rejected applicants | Needs rejected-applicant data |
| 10 | [Kozodoi et al. (2025, EJOR 324(2))](https://arxiv.org/abs/2407.13009) | Bias-aware self-learning; finds reject inference gives modest gains, bias-aware *evaluation* gives \~8% profit | Supports our focus on evaluation and decisions |
| 11 | [RMT-Net (2022, arXiv 2206.00568)](https://arxiv.org/pdf/2206.00568) | Reject-aware multi-task net for missing-not-at-random data | Rejection, not information gaps |
|  | **D. Calibration, fairness, missingness, models** |  |  |
| 12 | [Tabular foundation models for credit risk (2026, arXiv 2605.18147)](https://arxiv.org/pdf/2605.18147) | Benchmarks TabPFN-type models for PD/LGD; conjectures gains in small-data settings | Not tested on thin-file subgroups |
| 13 | [Calibrated Credit Intelligence (2026, arXiv 2603.06733)](https://arxiv.org/html/2603.06733v1) | Bayesian NN + fair GBM on Home Credit Stability with time split; trades off AUC, calibration, fairness, stability | No information-tier analysis |
| 14 | [Han, Jung & Yoo, SMART (2025, Sci. Reports)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12041391/) | Structured-missingness reconstruction for credit scoring | Imputes; does not price what is missing |
| 15 | [Aronsson et al., active feature acquisition survey (2025 / IJCAI 2026)](https://arxiv.org/html/2502.11067) | Taxonomy of methods that decide which features to acquire per instance | Never applied to credit-bureau acquisition decisions |
| 16 | [Kozodoi, Jacob & Lessmann (2022, EJOR 297(3))](https://arxiv.org/pdf/2103.01907v3) | Fairness criteria and processors in profit-based scoring; recommends separation | Groups by protected attribute, not by information |

**Older anchors worth citing:** Björkegren & Grissen (mobile-phone data predicts repayment for thin-file borrowers, [World Bank](https://documents1.worldbank.org/curated/en/811881575657172759/pdf/Behavior-Revealed-in-Mobile-Phone-Usage-Predicts-Credit-Repayment.pdf)); Agarwal et al. 2020 (mobile and social footprints expand credit and lower default, [paper](https://www.jbs.cam.ac.uk/wp-content/uploads/2020/08/2020-06-conference-paper-agarwal-alok-ghosh-gupta.pdf)); Gunnarsson et al. 2021, EJOR (deep learning for credit scoring: do or don't).

### Gap statement

1. Accuracy gains from extra data are established (1, 4, 8); **decision-level exclusion cost on open data is not**.
2. Blattner & Nelson show the cost lies in data, not models (3), but only for US mortgages with private data. **No reproducible ML-side counterpart exists.**
3. **No study tests whether masking features is a valid proxy for real thin files.**
4. Calibration and fairness work (13, 16) groups people by protected attribute or time, **never by information availability**.
5. Feature-acquisition methods (15) exist but have **not been used to decide when buying bureau data, or referring an applicant, beats rejecting them**.

## 4. Constructive critique: what a Q1 reviewer will say, and the fix

**The core idea is good, and the supervisor's instinct to frame it around inclusion is right. The weak point is that the experiment as written can only confirm what everyone expects.** Each objection below has a concrete fix that is built into Sections 5–7.

| # | Likely reviewer objection | Severity | Fix |
| --- | --- | --- | --- |
| 1 | "More features give a higher AUC. This is known (Hlongwane et al. 2024, same dataset)." | Fatal if unaddressed | Make the outcome economic: approval rate, wrongly rejected good borrowers, profit at a fixed bad rate. AUC becomes a secondary table. |
| 2 | "Group A contains EXT\_SOURCE, an external credit score, so it is not limited information." | High | Split into A0 (form only) and A+ (form + external score). EXT becomes its own source. |
| 3 | "Masking bureau data for thick-file borrowers does not simulate real thin-file borrowers." | High | Analyse the natural thin cohort separately and report the *masking gap* (simulated vs. natural performance). This becomes a finding, not a weakness. |
| 4 | "Groups B/C are arbitrary bundles." | Medium | Five named sources, all 16 subsets, exact Shapley value per source. A/B/C stay as labelled points. |
| 5 | "Labels exist only for approved loans, so you cannot claim financial exclusion." | High, cannot be fully fixed | Define *counterfactual* exclusion inside the observed population; say clearly that the true rejected pool is unobserved; cite Kozodoi et al. 2025 on sampling bias; sensitivity check using previously refused applicants' features. |
| 6 | "Random CV on a dataset without dates; results may not hold over time." | Medium | Replicate the key results on Home Credit Credit Risk Model Stability with a WEEK\_NUM time split. |
| 7 | "Uncalibrated probabilities make approval-rate comparisons meaningless." | Medium | Calibrate per tier on held-out folds; report ECE, Brier, calibration slope by tier and subgroup. |
| 8 | "Where is the method? This is an evaluation study." | Medium for EJOR/DSS, high for ESWA | Add a light, model-agnostic method: source-dropout training + tier-conditional calibration + approve / reject / refer rule. It must not depend on beating LightGBM. |
| 9 | "Information costs nothing in your study." | Low–medium | Attach illustrative acquisition costs to BUR and EXT (e.g., a bureau query fee as a % of loan) and show the value-of-information net of cost. |
| 10 | "Fairness is mentioned but not measured." | Medium | Measure the incidence of avoidable exclusion by age band, gender and income type; equal-opportunity gap on good borrowers. |

### What to drop or avoid

- **Do not transfer the evidence-gated hybrid from the fraud paper as the headline.** It trailed LightGBM there, and a reviewer will see it as recycling. Reuse only the idea that the model should know how much evidence it has.
- **Do not claim to "solve" financial inclusion.** Claim to *measure* the avoidable part and show how much a scarcity-aware rule recovers.
- **Do not use SMOTE.** It distorts calibration, which is central here. Use class weights or none.

### Honest assessment

With fixes 1–4 and 7, this is a solid ESWA / DSS / Financial Innovation paper. Adding 3 (masking gap) and 5–6 done carefully gives it a credible shot at EJOR, which publishes most of the credit-scoring work cited here.

## 5. Research questions, hypotheses and novelty

**Working title:** *The Cost of Information Scarcity: Measuring and Reducing Avoidable Credit Exclusion for Borrowers with Limited Financial Histories.* It keeps the supervisor's title and names the measurable outcome.

### Research questions

1. **RQ1 — Value of each source.** How much predictive and economic value do the external score, bureau history, internal application history and internal repayment behaviour each add, over the application form alone?
2. **RQ2 — Avoidable exclusion.** At a fixed portfolio bad rate, how many creditworthy applicants are rejected only because information is missing, and who are they?
3. **RQ3 — Simulated vs. natural scarcity.** Does hiding sources from thick-file borrowers reproduce the performance seen on borrowers who really lack those sources?
4. **RQ4 — Remedy.** Can a scarcity-aware decision system recover part of the avoidable exclusion without raising the bad rate, and what is the minimum information set that reaches near full-information decisions?

### Key definitions

A decision policy under information set S approves applicant i when the calibrated default probability is below a threshold chosen so the approved portfolio's bad rate equals a target b\* (we use several, e.g. 3%, 5%, 7%). F is full information.

```latex
\mathrm{AE}(S) = \Pr\big(\text{rejected under } S,\ \text{approved under } F \mid y = 0\big)
```

Avoidable exclusion: the share of good borrowers turned away under S who would be approved with full information at the same bad rate.

```latex
\phi_k = \sum_{T \subseteq K \setminus \{k\}} \frac{|T|!\,(|K|-|T|-1)!}{|K|!}\,\big[v(T \cup \{k\}) - v(T)\big]
```

Shapley value of information source k, with K = {EXT, BUR, PREV, BEH}, APP always present, and v = reduction in avoidable exclusion (or profit, or AUC). With 4 sources this is exact from the 16 trained subsets.

```latex
\mathrm{MG}(S) = M\big(\text{masked thick-file to } S\big) - M\big(\text{naturally limited to } S\big)
```

Masking gap for metric M (AUC, ECE, AE). Positive MG means simulation studies overstate how well lenders can serve real thin-file borrowers.

### Hypotheses

- **H1.** Avoidable exclusion under A0 is economically material at every b\*, and the external score and internal repayment behaviour carry the largest Shapley shares.
- **H2.** Avoidable exclusion is concentrated in younger applicants and specific income types (e.g., pensioners, unemployed, students), not spread evenly.
- **H3.** The masking gap is positive: simulated scarcity overstates performance for real thin-file borrowers.
- **H4.** Tier-conditional calibration plus a refer-for-information option recovers a significant share of AE at an unchanged bad rate.
- **H5.** The ordering of source values and the sign of the masking gap hold over time on the Stability dataset.

### Novelty statement (for the cover letter)

We introduce *avoidable exclusion* as a decision-level, source-decomposable measure of the cost of information scarcity in credit scoring. We are the first to test whether feature masking is a valid proxy for genuine thin-file borrowers, and we propose a model-agnostic scarcity-aware decision rule, validated on two public Home Credit datasets including a temporal replication.

## 6. Methodology and pipeline

**Seven stages, each a separate cached notebook; LightGBM is the workhorse and every claim is judged at the decision level.**

### 6.1 Steps

1. **Collect.** Download both Home Credit datasets with the Kaggle API into Drive (`HomeCredit/HCDR/raw`, `HomeCredit/CRMS/raw`). Convert CSV to Parquet once; never re-read CSVs.
2. **Clean.** Downcast dtypes. Fix known anomalies: DAYS\_EMPLOYED = 365243 (pensioner placeholder) → missing + flag; XNA / XAP categories → missing; CODE\_GENDER = XNA rows dropped (4 rows). Keep missingness as information; never impute before splitting.
3. **Build sources.** One feature block per source, aggregated to applicant level (SK\_ID\_CURR). All Home Credit DAYS\_\* are relative to the current application, so only records with negative day offsets are used (no look-ahead).
   - APP: form fields, ratios (credit/income, annuity/income, credit/goods), age, employment length. Excludes EXT\_SOURCE and bureau-enquiry columns.
   - EXT: EXT\_SOURCE\_1–3, their mean, min, and missing count.
   - BUR: count, active share, overdue sums and max, debt/limit ratios, months since last loan, bureau\_balance DPD share; AMT\_REQ\_CREDIT\_BUREAU\_\*.
   - PREV: counts by status (approved / refused / canceled), refusal share, days since last refusal, requested vs. granted amount ratio.
   - BEH: late-payment share, days past due mean/max, underpayment ratio, POS and card utilisation, recency-weighted versions.
   - Availability flags: has\_BUR, has\_PREV, has\_BEH, n\_bureau\_loans, history length. These define the natural cohorts.
4. **Define cohorts.** *Thick* = has BUR and PREV. *Natural thin* = no BUR and no PREV. *Partial* = one of them. Masked versions: thick-file applicants with sources set to missing, exactly as a thin-file applicant would look.
5. **Split.** Stratified 5-fold CV × 3 seeds on HCDR, stratified by TARGET × cohort so every fold has thin-file defaults. Inner 80/20 split for early stopping and calibration. On CRMS: train weeks 0–60, calibrate 61–70, test the rest (adjust to the actual WEEK\_NUM range).
6. **Train.** For each of the 16 source subsets: LR-WoE and LightGBM (all), CatBoost and the neural model (on A0, A+, B, C and Full only, to save time). Then the scarcity-aware model (6.3).
7. **Decide and evaluate.** Calibrate, simulate approval policies at b\* ∈ {3%, 5%, 7%}, compute the metrics in 6.4, bootstrap 1,000× for 95% CIs, DeLong for AUC differences, paired bootstrap for AE differences.

### 6.2 Models and why

| Model | Role | Why |
| --- | --- | --- |
| Logistic regression with WoE binning | Regulatory baseline | The scorecard banks actually use; interpretable; shows whether gains need ML at all |
| LightGBM | Main workhorse | Strongest on this dataset in every study above; native missing-value handling; fast on CPU |
| CatBoost | Robustness check | Handles high-cardinality categoricals (occupation, organisation type); checks findings are not LightGBM-specific |
| FT-Transformer with source tokens | Neural comparator | A missing source is simply an absent token, which matches the scarcity problem; you already used FT-Transformer in the BAF work |
| TabPFN-2.5 | Small-data test on the thin cohort only | Pre-trained priors may help where data is scarce; it handles up to \~50k rows, so it fits the natural thin cohort ([Prior Labs, 2025](https://arxiv.org/pdf/2511.08667)) |
| Scarcity-aware wrapper (ours) | Proposed method | Wraps LightGBM (and optionally FT-T); see 6.3 |

### 6.3 Proposed method: Scarcity-Aware Credit Decisioning (SACD)

Three light components, each ablated separately:

1. **Source dropout.** One model is trained on all applicants, but during training each source block is randomly hidden (with the availability flags set accordingly). One model then serves every tier instead of 16, and learns how thin-file applicants actually look.
2. **Tier-conditional calibration.** Separate isotonic (or Venn-Abers) calibrators per availability pattern, fitted on held-out folds. Thin-file probabilities are usually miscalibrated by a single global calibrator; this fixes the approval threshold for them.
3. **Approve / reject / refer.** For an applicant near the threshold with missing sources, estimate the expected value of acquiring the missing source (from the subset models: how often it would flip the decision, times the profit difference, minus an assumed acquisition cost). Refer when that value is positive; otherwise decide. Report how much AE is recovered at a fixed refer budget (e.g., 5% of applicants).

This is a light method by design. Its value is that it turns the measurement into an actionable policy and works on top of any scorer.

### 6.4 Evaluation metrics

| Dimension | Metrics |
| --- | --- |
| Discrimination | ROC-AUC, PR-AUC, KS, H-measure |
| Calibration | Brier, ECE (15 bins), calibration slope and intercept, reliability curves by tier |
| Inclusion | Approval rate at b\*, avoidable exclusion AE(S), share of good borrowers approved (TPR on goods) |
| Economics | Expected profit at b\* with an assumed margin and loss-given-default; EMP (expected maximum profit) |
| Fairness / incidence | AE and TPR-on-goods gaps by age band, gender, income type, education |
| Value of information | Shapley shares of each source for AUC, AE and profit; masking gap MG(S) |
| Stability (CRMS) | Weekly Gini and the competition stability metric |

### 6.5 Which features and combinations add information

**Yes, this is studied, and it fits the pipeline at three levels.** The standard tool is the Shapley value applied to the predictive power of feature subsets: [SAGE (Covert, Lundberg & Lee, NeurIPS 2020)](https://arxiv.org/abs/2004.00668) for a fitted model, and [SPVIM (Williamson & Feng, ICML 2020)](https://arxiv.org/abs/2006.09481), which retrains on sampled subsets and gives confidence intervals. [Au et al. (2022, Data Mining and Knowledge Discovery)](https://arxiv.org/abs/2104.11688) extend permutation, refitting and Shapley importance to feature *groups*, with a sequential procedure that finds a stable, well-performing combination.

Key distinction: SHAP and permutation importance say what a trained model *uses*; only retraining says what the information is *worth* if it were never collected. This study needs the second.

| Level | Question | Method | Where |
| --- | --- | --- | --- |
| Source (5 blocks) | Which data source adds most, alone and in combination? | Exact Shapley over the 16 retrained subsets (already in E1); pairwise interaction = v(S∪{j,k}) − v(S∪{j}) − v(S∪{k}) + v(S) | N3, N6 |
| Feature group inside a source (e.g., BUR: overdue, enquiries, debt, recency) | Which part of the bureau file carries the value? | Grouped Shapley with retraining, sampled subsets (SPVIM-style) | N6, optional E9 |
| Single column | Which columns drive the full model? | TreeSHAP mean | SHAP |

Add one experiment, **E9: minimum sufficient feature set**: forward selection over feature groups, ranked by grouped Shapley, stopping when profit is within 1% of Full. This answers "with 5 of 10 inputs, which ones carry the score" directly, and strengthens E7.

## 7. Draft architecture

**Each stage is its own Colab notebook that reads the previous stage's cached output from Drive, so a disconnect costs one stage, not the project.** The accented box is the methodological contribution; baselines bypass it so the comparison is clean.

&#91;embedded content: research pipeline · 7 stages, N0–N6\]

Data flows top to bottom; the only branch is baseline scorers going straight to the decision simulator.

### Notebook plan

| Notebook | Input | Output (cached in Drive) | Rough Colab time |
| --- | --- | --- | --- |
| N0 feasibility (ready, attached in chat) | Kaggle CSVs | Parquet, coverage, cohort sizes, quick tier AUCs, indicative AE | \~30–45 min first run |
| N1 clean (CRMS too) | Parquet | Cleaned tables, anomaly flags | \~15 min |
| N2 sources + cohorts | Cleaned tables | One Parquet per source block, cohort labels, fold ids | \~30 min |
| N3 model zoo | Source blocks, folds | Out-of-fold predictions per model × subset × seed | 3–5 h, resumable per subset |
| N4 SACD | OOF predictions, source blocks | Calibrators, SACD predictions, refer decisions | \~1 h |
| N5 decision simulator | All predictions | Approval / AE / profit tables per b\*, tier, subgroup | \~10 min |
| N6 evaluation | N5 tables | Figures, Shapley values, masking gap, CIs, paper tables | \~30 min |

### Code layout

```text
info_scarcity/
  config.py            paths, seeds, b* targets, source groups
  data/clean.py        anomaly fixes, dtype downcasting
  data/sources.py      build_app / build_ext / build_bur / build_prev / build_beh
  data/cohorts.py      availability flags, natural cohorts, masking
  models/zoo.py        lr_woe, lgbm, catboost, ftt, tabpfn wrappers (fit / predict_proba)
  models/sacd.py       source dropout, tier calibration, refer rule
  eval/policy.py       approve_at_bad_rate, avoidable_exclusion, profit
  eval/metrics.py      AUC, KS, H-measure, ECE, Brier, slope, fairness gaps
  eval/shapley.py      exact source Shapley over the 16-subset lattice
  eval/stats.py        bootstrap CIs, DeLong, paired tests
notebooks/N0 … N6      thin notebooks that import the package and cache to Drive
```

Every notebook checks for its output file first and skips finished work, the same session pattern you used for the BAF experiments.

## 7A. Version 2: giving the model a lender's instinct (keeps A/B/C)

**A loan officer's instinct can be formalised as three checks, and it fits the supervisor's A/B/C design instead of replacing it.** A/B/C stay as the main experiment. Their models also become a panel of experts who know different amounts, and the new *instinct layer* reads that panel the way an experienced officer would.

### The three instincts, and who has studied them

| Instinct | What the officer thinks | Formal idea | Closest prior work | How we build it |
| --- | --- | --- | --- | --- |
| Familiarity | "Nobody I have seen looks like this." | Atypicality / out-of-distribution score | [Trust score, Jiang et al. (NeurIPS 2018)](https://arxiv.org/abs/1805.11783): agreement between the classifier and a nearest-neighbour classifier; isolation-forest novelty filtering in [Kozodoi et al. (2025)](https://arxiv.org/abs/2407.13009); [two-stage OOD credit model (arXiv 2209.08848)](https://arxiv.org/pdf/2209.08848) | kNN distance to past good and bad borrowers in a LightGBM leaf embedding; isolation forest; trust score |
| Coherence | "Great history, but the story doesn't add up." | Disagreement between information sources | No credit paper found that uses disagreement between information tiers as a signal; this is our contribution | Signed gap between tier predictions (e.g., PD\_C − PD\_A); residual when one source is predicted from another (e.g., bureau debt from stated income) |
| Credibility | "This profile could be dressed up." | Strategic classification: a Stackelberg game where the lender commits to a rule and applicants best-respond | Hardt et al. 2016; [Björkegren, Blumenstock & Knight, *Manipulation-Robust Prediction*](https://arxiv.org/abs/2004.03865), accepted at AER 2026, field test on digital credit in Kenya; [Milli et al. (2019)](https://arxiv.org/abs/1808.08460) on who pays for cautious rules | Give each source a manipulation cost (self-reported form fields cheap, bureau and external score expensive, internal repayment behaviour near impossible); train against simulated best responses |

The real-world case for this is synthetic identity fraud. Fake identities build a clean record over months or years and default once credit lines are maxed out ([McKinsey](https://www.mckinsey.com/business-functions/risk/our-insights/fighting-back-against-synthetic-identity-fraud)). That is exactly the "too good, and nobody looks like this" profile.

### Where the game theory is, and why it is new here

1. **Cooperative game (already in the plan):** Shapley values price how much each information source is *worth*.
2. **Non-cooperative game (new):** a Stackelberg game prices how far each source can be *trusted*. It is trained as an alternating best-response loop, the "dynamic competitive" part. The lender fits a model; an adversary moves defaulters' cheap fields within a cost budget until they would be approved; those profiles are added to training as defaulters; repeat 3–5 rounds.
3. **The new question this creates:** thin-file applicants depend mostly on cheap, self-reported information, so a sceptical model will hit them hardest. Milli et al. show that cautious rules put the burden on honest applicants, often from disadvantaged groups. No study we found measures this *price of scepticism* together with information scarcity. That is the headline novelty of version 2.

### How the instinct changes the decision

The instinct layer outputs a trust score T between 0 and 1 for each applicant. It is used in three ways, each ablated:

- **As features:** familiarity, coherence and credibility signals fed into the final scorer.
- **As a gate:** approve only if PD is under the cutoff *and* T is high; low T with low PD means refer for checks, not approve.
- **As graduated lending:** a thin-file applicant with low PD but low familiarity gets a smaller starter loan instead of a rejection. This protects inclusion.

### Updated architecture

&#91;embedded content: architecture v2 · A/B/C experts + instinct layer\]

This replaces the diagram in Section 7. The tier experts are the supervisor's design unchanged; everything in the accented band is new, and every part of it can be switched off for ablation.

### New questions, hypotheses and experiments

- **RQ5.** Does a lender's instinct, formalised as familiarity, coherence and credibility, carry risk information the score misses, and what does it cost in inclusion?
- **H6.** Applicants in the lowest trust decile default more than their predicted PD (residual risk > 0).
- **H7.** The price of scepticism (extra avoidable exclusion caused by the instinct layer) is larger for thin-file applicants than for thick-file ones, and graduated lending recovers most of it.

| ID | Experiment | Output |
| --- | --- | --- |
| E10 | Observed minus predicted default rate by trust decile, overall and per tier | Whether the instinct carries real signal (no fraud labels needed) |
| E11 | Manipulation stress test: at test time, shift defaulters' cheap fields by their best response under budgets of 5–20% | AUC and bad-rate damage for the standard vs. the Stackelberg-trained model |
| E12 | Price of scepticism: AE with vs. without the instinct layer, by cohort, age, gender; with and without graduated lending | The trade-off curve between safety and inclusion |
| E13 | Ablation: each instinct alone, pairs, all three | Which instinct matters; reuses the Shapley machinery |

### Honest limits

- Home Credit has no fraud labels, so manipulation results are a *stress test*, not observed gaming. Say so plainly; E10 is the evidence from real outcomes.
- "Unusual" is not "dishonest". Atypical profiles are common among exactly the thin-file people this paper wants to include. That is why E12 is required, not optional.
- Keep the instinct layer separate from the scorer so it can be switched off and measured.
- Your fraud work's familiarity-conditioned calibration is a useful starting point for the familiarity signal, but here it serves a credit decision and is evaluated on inclusion, so it is not a transfer of the fraud model.

### Updated notebook plan

N0–N2 unchanged. **N3** trains the A, B, C and Full tier experts (supervisor's design, plus the lattice). **N4a** computes familiarity and coherence. **N4b** runs the Stackelberg training loop. **N5** applies the trust-aware decision rule. **N6** reports E1–E13. The scarcity-aware rule in 6.3 is folded into N5.

## 7B. Presumption of default: approve only when the evidence clears the applicant

**Your rule ("treat every applicant as a defaulter until every expert says otherwise") already exists in statistics as *conformal selection*, and it gives something lenders want: a guaranteed ceiling on the bad rate of the approved portfolio.** [Jin & Candès (JMLR 2023)](https://arxiv.org/abs/2210.01408) treat each candidate as a hypothesis test: the null is "this one is bad", and rejecting the null means selecting the candidate. Their method controls the share of selected candidates that are actually bad (the false discovery rate). In lending, that share *is* the portfolio bad rate. They applied it to job hiring and drug discovery; our searches found no credit application, which makes it a clean contribution here.

### How it works, step by step

1. **Start from the null.** For each applicant j: H0 = "j will default".
2. **Each expert gives evidence against the null.** Experts = tier models A, B, C, Full. For expert k, compare applicant j's score with the scores of known defaulters in a held-out calibration set:

```latex
p_{jk} = \frac{1 + \#\{\, i \in \text{calibration defaulters} : s_k(x_i) \ge s_k(x_j) \,\}}{n_{\text{cal}} + 1}
```

Small p means "this applicant looks safer than almost every real defaulter, according to expert k".

3. **Combine the experts.** This is your "numbering system". Three options, from strict to flexible:

| Rule | Your words | Formal version | Behaviour |
| --- | --- | --- | --- |
| Unanimous | "all agree he is not a defaulter" | Approve only if every expert's p ≤ α (intersection–union test) | Valid, but the strictest: hurts inclusion most |
| Supermajority | "90% of them agree" | Take the k-th smallest p across m experts and multiply by m/k (Rüger's rule), with k = 0.9m | Valid under any dependence between experts |
| Weighted evidence | "add them up" | Turn each p into an e-value, then average the e-values | Valid under any dependence; usually the most powerful |

E-values are the cleanest way to "add up" evidence. [Vovk & Wang (Annals of Statistics, 2021)](https://www.doi.org/10.1214/20-AOS2020) show they can be merged simply by averaging, even when the experts are correlated. Our tier models certainly are, since they share the application data. An e-value of 20 reads as "20-to-1 evidence that this applicant is not a defaulter".

4. **Let the instinct veto.** Familiarity, coherence and credibility (Section 7A) cannot prove someone is good; they can only raise doubt. So they act as vetoes: if any is triggered, the applicant's combined e-value is set to 0 (or shrunk). Lowering an e-value never breaks its validity, so the bad-rate guarantee still holds.
5. **Select.** Apply e-BH (the e-value version of Benjamini–Hochberg) at level α = target bad rate. Approved applicants are those whose evidence clears the threshold.
6. **Explain rejections.** Each rejected applicant has a record of which expert or which veto stopped them. That is a ready-made adverse-action reason, which regulators require.

### What this adds to the paper

- A decision rule with a **finite-sample guarantee on the approved bad rate**, instead of a cutoff tuned by hand.
- A direct, honest way to measure information scarcity: thin-file applicants have fewer informative experts, so they collect less evidence and fewer clear the bar. The gap in clearance rate between tiers *is* the cost of scarcity, now with a statistical interpretation.
- New experiment **E14**: unanimous vs. 90% supermajority vs. e-value averaging, with and without instinct vetoes, comparing approval rate, realised bad rate (should stay ≤ α) and avoidable exclusion per cohort.

### Caveats

- The guarantee needs calibration and test applicants to be exchangeable. That holds for random splits on Home Credit Default Risk, but not over time on the Stability data; there, use weighted conformal methods or report it as approximate.
- Unanimity is very conservative. Expect it to exclude many thin-file applicants; that is a result to report, not hide.
- With 8% defaulters and \~60,000 calibration applicants there are \~5,000 calibration defaulters, which is enough for fine-grained p-values.

## 7C. Data structure, labels and study type

**This is a supervised study: one binary label, on the main application table only.** The other parts (familiarity, coherence, credibility) are unsupervised or simulated add-ons, and the decision rule is conformal.

&#91;embedded content: Home Credit Default Risk · 7 tables, 3 keys\]

Only the highlighted table has the label. Every other table is aggregated up to one row per applicant before modelling; row counts are approximate until N0 confirms them.

### Labels: what exists and what does not

| Label | Exists? | Notes |
| --- | --- | --- |
| TARGET (default) | Yes, application\_train only (307,511 rows, \~8.07% = 1) | 1 = client had payment difficulties: late more than X days on at least one of the first Y instalments ([definition](https://gegznav.github.io/ds-projects/home-credit)). X and Y are not disclosed, so this is not the bank's usual 90-days-past-due default. |
| application\_test labels | No (48,744 rows, held by Kaggle) | Usable as an unlabelled pool for the familiarity model |
| Outcomes for rejected applicants | No | Labels exist only for granted loans (sampling bias, Section 4) |
| Fraud / manipulation labels | No | Credibility results are stress tests on simulated gaming |
| Past decisions | Yes, as features | previous\_application.NAME\_CONTRACT\_STATUS: approved, refused, canceled, unused. These are earlier decisions, not outcomes of this loan |
| Application date | No | Hence random splits; time splits only on the Stability dataset |

### Which kind of learning each part uses

| Part | Learning type | Uses TARGET? |
| --- | --- | --- |
| Tier experts A, B, C, Full | Supervised binary classification | Yes |
| Conformal p-values / e-values | Distribution-free calibration on held-out labelled data | Yes, only the calibration defaulters |
| Familiarity | Unsupervised novelty detection (isolation forest, kNN) | No; can also use the unlabelled test set |
| Coherence | Derived from the supervised experts' disagreement | Indirectly |
| Credibility | Simulation (best-response gaming) + supervised retraining | Yes |
| Evaluation | Supervised metrics on held-out folds | Yes |

What I advised against earlier was **reinforcement learning**, not game theory. Reinforcement learning needs a sequence of decisions and their consequences over time; this dataset has one decision per applicant and one outcome. The Stackelberg game in 7A stays in the plan.

## 7D. Results of the first full run (5 December 2026)

**Missing information, not model choice, decides who gets credit.** At a 5% bad rate, a lender with only the application form approves 75.5% of good borrowers; with full information, 88.0%. That is a 12.5-point gap. Replacing a logistic-regression scorecard with XGBoost on the same full data is worth only 3.1 points (85.0% → 88.0%). All cutoffs hit their bad-rate targets (realised 4.96–5.03% for a 5% target), and calibration error is about 0.001.

### Feasibility

The go / no-go check failed: only 2,470 applicants (0.8%) have neither a bureau file nor Home Credit history, with 180 defaults. They default *less* (7.3%) than thick-file applicants (7.8%). The study therefore uses the partial cohorts for RQ3: 20,780 test-half applicants with no bureau file and 7,058 with no earlier Home Credit loans.

### RQ1: what each source is worth

| Tier | Information | AUC |
| --- | --- | --- |
| A0 | form only | 0.712 |
| B | form + earlier Home Credit applications | 0.727 |
| C | form + bureau + full repayment history | 0.764 |
| A+ | form + three external-score columns | 0.764 |
| Full | everything | 0.787 |

The three external-score columns are worth as much as all three history tables together. Exact Shapley shares of the AUC gain: external score 47.5%, bureau 22.4%, repayment behaviour 20.2%, earlier applications 9.9%. The supervisor's tier B adds the least.

### RQ2: good borrowers lost to missing information

&#91;embedded content: results.xlsx, sheet avoidable\_exclusion · run of 5 Dec 2026 · 154,012 test-half applicants\]

The stricter the lender, the more missing information costs: a form-only lender loses 35.5% of good borrowers at a 3% target, 3.5% at 7%. All 95% confidence intervals are within ±0.2 points.

**Who loses most, at a 5% bad rate (form-only lender vs. full information):**

| Group | Good borrowers lost | Group default rate |
| --- | --- | --- |
| Age under 25 | 31.3% | 12.4% |
| Age 25–35 | 25.0% | 10.8% |
| Age 35–50 | 16.8% | 8.1% |
| Age 50+ | 7.7% | 5.7% |
| Men | 22.5% | 10.2% |
| Women | 12.9% | 7.0% |
| Working | 21.4% | 9.7% |
| Pensioners | 5.8% | 5.4% |

The losses track each group's default rate closely: riskier groups have more good borrowers near the cutoff. Before claiming a disparity, the paper must separate "more borrowers near the cutoff" from "information is worse for this group" (next steps).

### RQ3: masking vs. real thin files (size-matched)

| Applicants really missing | n (defaults) | Default rate vs. thick | AUC real vs. masked (95% range) | ECE real vs. masked | p |
| --- | --- | --- | --- | --- | --- |
| Bureau and Home Credit history | 1,213 (88) | 7.3% vs 7.9% | 0.752 vs 0.713 \[0.660, 0.762\] | 0.009 vs 0.014 | 0.86 |
| Bureau only | 20,780 (2,136) | 10.3% vs 7.9% | 0.726 vs 0.728 \[0.717, 0.741\] | 0.0075 vs 0.0036 | 0.005 |
| Home Credit history only | 7,058 (417) | 5.9% vs 7.9% | 0.744 vs 0.748 \[0.725, 0.769\] | 0.0051 vs 0.0060 | 0.72 |

**Masking reproduces the ranking every time but misses calibration where the real group's default rate differs.** Applicants with no bureau file are genuinely riskier (10.3%), and their probabilities are twice as miscalibrated as masking predicts (p = 0.005). A masking-only study would miss this.

### RQ5: the instinct layer

- **The signal is real but small.** The least-trusted 10% default at 17.5% against a predicted 15.7% (+1.8 points, standard error 0.3). The most-trusted half is slightly over-predicted (−0.3 to −0.5 points). Credibility is the strongest single signal (+2.0 points in its lowest decile), then coherence (+0.9) and familiarity (+0.5).
- **As a veto it costs more than it saves.** Vetoing the lowest trust decile lowers the bad rate to 4.35% but approves 80.3% of good borrowers. Simply tightening the Full model's cutoff to the same 4.35% approves 83.3%. Scepticism as a hard rule is dominated by a stricter cutoff.
- **As extra model input it adds almost nothing:** panel AUC 0.7875 without vs. 0.7885 with the instinct signals.

### Credibility stress test (mimicry)

Defaulters who copy the self-reported details of real, safe-looking borrowers fool the current model. Its AUC falls from 0.788 to 0.742, and the share of defaulters approved at the 5% cutoff rises from 52.1% to 61.0%. Training against this attack (one Stackelberg round) costs 1.3 points of clean AUC (0.775) and 1.3 points of good borrowers approved (86.8% vs 88.0%). Its AUC of 0.943 on the same kind of attack is an optimistic upper bound: it was tested on the attack it trained on.

### RQ4: presumption of default (target bad rate 5%)

| Rule | Good borrowers approved | Realised bad rate | Natural thin-file goods approved |
| --- | --- | --- | --- |
| Learned panel score + conformal guarantee (ours) | 88.4% | 4.99% | 91.2% |
| Single Full model + conformal guarantee | 88.0% | 4.96% | 89.7% |
| 4 of 5 experts must agree | 46.6% | 2.29% | 54.2% |
| Evidence average | 16.4% | 1.18% | 24.4% |
| All 5 experts must agree | 10.3% | 1.01% | 17.8% |

The guarantee held for every rule. Demanding agreement between experts wastes most of the risk budget; a learned combination of the experts keeps the guarantee and serves as many good borrowers as the best single model (88.3% for the Full model at the same 4.99% bad rate). The gain over the Full model is within noise.

### Caution on the scoreboard

The scoreboard (Cell 25) shows the panel approving 89.7% of good borrowers at 5%, but its realised bad rate is 5.20%, over target. Part of that gain comes from overshooting. Compared at equal bad rates, the panel matches the Full model; it does not beat it.

### What holds up for the paper

1. The cost of missing information is large, precise (95% CIs about ±0.2 points) and depends on risk appetite: 35.5% of good borrowers lost at a 3% bad rate, 16.1% at 5%, 3.5% at 7%.
2. One external score is worth as much as three history tables.
3. Masking gets ranking right but calibration wrong for real no-bureau applicants.
4. Lender scepticism carries real signal, but as a hard veto it is dominated by a stricter cutoff.
5. A presumption-of-default rule with a statistical bad-rate guarantee works without losing borrowers, if experts are combined by learning rather than by voting.
6. Self-reported fields are a real weak point: mimicry raises approved defaulters by 9 points.

The model-side contribution (panel, instinct as features) is weak. The paper should lead with measurement and the guaranteed decision rule, not with a new model.

### Next steps

- [ ] Report every approval comparison at equal realised bad rate (lending frontier), not at the cutoff set on the calibration half.
- [ ] Cross-attack stress test: train against mimicry, test against inflation, and the reverse.
- [ ] Separate "near the cutoff" from "worse information" in the who-loses analysis (compare groups at matched predicted risk).
- [ ] Repeat with 3 seeds and replicate on the Credit Risk Model Stability dataset (time split).

## 8. Experiments, timeline, risks and target journals

**About 14 weeks on Colab free tier, with a hard go / no-go after week 1.**

### 8.1 Experiment matrix

| ID | Experiment | Answers | Main output |
| --- | --- | --- | --- |
| E1 | LightGBM + LR-WoE on all 16 source subsets | RQ1 | Information-value curve; source Shapley shares for AUC, AE, profit |
| E2 | Approval simulation at b\* = 3, 5, 7% for every subset | RQ2 | Avoidable exclusion per tier with 95% CIs |
| E3 | AE incidence by age band, gender, income type, education | RQ2 | Who bears the cost of scarcity |
| E4 | Natural thin vs. masked thick at the same information set | RQ3 | Masking gap MG(S) for AUC, ECE, AE |
| E5 | CatBoost, FT-Transformer, TabPFN on A0, A+, B, C, Full | Robustness | Findings are not tied to one model family |
| E6 | SACD and its three ablations (no dropout / global calibration / no refer) | RQ4 | AE recovered at equal bad rate and fixed refer budget |
| E7 | Minimum sufficient information: smallest subset within 1% of full-information profit | RQ4 | The supervisor's "minimum information" claim, made precise |
| E8 | E1, E2, E4, E6 repeated on CRMS with a time split | H5 | Temporal stability of the conclusions |

### 8.2 Roadmap

&#91;embedded content: roadmap · 6 phases, 14 weeks, 3 gates\]

If Gate 1 fails, the natural-thin analysis (E4) becomes a short descriptive section on the partial cohort, and CRMS becomes the main dataset if its thin segment is larger.

### 8.3 Risks and fallbacks

| Risk | Likelihood | Fallback |
| --- | --- | --- |
| Natural thin cohort too small | Medium | Use the *partial* cohort (no BUR or no PREV); pool HCDR + CRMS thin segments for E4 only |
| AE differences not significant | Low–medium | Report at several b\*; paired bootstrap has more power than separate CIs |
| SACD recovers little AE | Medium | Paper still stands on E1–E4 as a measurement contribution; SACD becomes "a first step" |
| CRMS too heavy for Colab RAM | Medium | Load only depth-0 and selected depth-1 tables with Polars lazy scans; sample non-defaults 1:5 with weights |
| EXT\_SOURCE dominates everything | High | That is itself a finding: report with and without EXT, and discuss what the external providers likely know |
| Reviewer: accepted-only sample | Certain | Explicit limitation + sensitivity check using previously refused applicants' features, citing Kozodoi et al. 2025 |

### 8.4 Target journals

Quartiles change yearly; confirm on Scimago before submitting.

| Journal | Fit | Note |
| --- | --- | --- |
| European Journal of Operational Research | Highest: publishes most credit-scoring, fairness and sampling-bias work cited here | Stretch target; needs E4 and E8 done well |
| Decision Support Systems | Strong: decision-level evaluation and policy | Good primary target |
| Expert Systems with Applications | Good if SACD shows clear gains | Weights methods more than measurement |
| Financial Innovation | Good: fintech and inclusion framing, open access | Check APC |
| International Review of Financial Analysis | Good for the economic and inclusion angle | Needs stronger finance framing in the introduction |

### 8.5 Next step

- [ ] Run N0 on Colab and share `feasibility_report.json`; the go / no-go and the final tier design depend on it.

## 9. References and sources

Pages opened or searched for this plan. Verify final bibliographic details (volume, pages) before citing.

1. Blumenstock, Chioda, Gertler, Higgins & Medina — [FinTech Lending to Borrowers with No Credit History, NBER WP 33208](https://www.nber.org/papers/w33208)
2. Blattner & Nelson — [How Costly is Noise? Data and Disparities in Consumer Credit](https://arxiv.org/abs/2105.07554)
3. Hlongwane, Ramaboa & Mongwe (2024) — [Enhancing credit scoring accuracy with a comprehensive evaluation of alternative data, PLOS ONE 19(5)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11108212/)
4. Yang & Vasistha (2026) — [Relational Graph Modeling for Credit Default Prediction](https://arxiv.org/html/2601.14633v1)
5. Calibrated Credit Intelligence (2026) — [arXiv 2603.06733](https://arxiv.org/html/2603.06733v1)
6. Kozodoi et al. (2025) — [Fighting Sampling Bias, EJOR 324(2)](https://arxiv.org/abs/2407.13009)
7. Kozodoi, Jacob & Lessmann (2022) — [Fairness in Credit Scoring, EJOR 297(3)](https://arxiv.org/pdf/2103.01907v3)
8. Ribeiro & Raimundo — [Confident Inlier Extrapolation for reject inference, ICLR 2026](https://iclr.cc/virtual/2026/10016524)
9. RMT-Net (2022) — [Reject-aware Multi-Task Network](https://arxiv.org/pdf/2206.00568)
10. Tabular foundation models for credit risk (2026) — [arXiv 2605.18147](https://arxiv.org/pdf/2605.18147)
11. Prior Labs (2025) — [TabPFN-2.5](https://arxiv.org/pdf/2511.08667)
12. Han, Jung & Yoo (2025) — [SMART, Scientific Reports](https://pmc.ncbi.nlm.nih.gov/articles/PMC12041391/)
13. Aronsson, Rahbar & Chehreghani — [A Survey on Active Feature Acquisition Strategies](https://arxiv.org/html/2502.11067)
14. Sunagatullin & Bahrami (2025) — [Modular Architectures for Interpretable Credit Scoring, JRFM 18(11)](https://www.mdpi.com/1911-8074/18/11/615)
15. Denknalbant et al. (2025) — [Credit Risk Estimation with Non-Financial Features](https://arxiv.org/pdf/2512.12783v3)
16. Di Maggio & Ratnadiwakara — [Invisible Primes: Fintech Lending with Alternative Data](https://haas.berkeley.edu/wp-content/uploads/03.-Dimuthu-Ratnadiwakara.pdf)
17. CFPB (2025) — [Update to the credit invisibles estimate](https://files.consumerfinance.gov/f/documents/cfpb_update-credit-invisibles-estimate_2025-06.pdf)
18. Björkegren & Grissen — [Behavior Revealed in Mobile Phone Usage Predicts Credit Repayment](https://documents1.worldbank.org/curated/en/811881575657172759/pdf/Behavior-Revealed-in-Mobile-Phone-Usage-Predicts-Credit-Repayment.pdf)
19. Agarwal, Alok, Ghosh & Gupta (2020) — [Financial Inclusion and Alternate Credit Scoring for the Millennials](https://www.jbs.cam.ac.uk/wp-content/uploads/2020/08/2020-06-conference-paper-agarwal-alok-ghosh-gupta.pdf)
20. Home Credit Credit Risk Model Stability — [dataset summary (Erdős Institute)](https://erdosinstitute.org/_files/ugd/cfa4f1_d40a575c4123496087d3aa78018431c6.pdf); [Kaggle competition](https://www.kaggle.com/competitions/home-credit-credit-risk-model-stability/)
21. Home Credit Default Risk — [Kaggle data](https://www.kaggle.com/competitions/home-credit-default-risk/data)
