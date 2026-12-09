# Research Record — The Cost of Missing Information in Credit Scoring

How the study grew from v1 to v4.1, what each version changed, what the final results are, and what is still open.

## 1. Problem

Lenders refuse many applicants who would have repaid. Part of the reason is risk. Part of it is that the lender simply knows too little about them. Young people, first-time borrowers and people with no bureau record are hit hardest.

Earlier work shows that more data raises AUC. It does not say:

- how many good borrowers are refused *only* because data is missing;
- who these people are, when compared at the same true risk;
- whether "hide the data and re-score" studies imitate real thin-file applicants;
- whether a bad-rate guarantee holds for every group;
- when a lender should pay for more data, and for whom.

## 2. Research questions

| RQ | Question | Main tool |
|---|---|---|
| RQ1 | What is each information source worth? | 16-model lattice, exact Shapley values (AUC and approvals) |
| RQ2 | How many good borrowers are lost, and who? | Avoidable exclusion (AE) at a fixed bad rate; same-risk incidence |
| RQ3 | Does masking imitate real thin-file applicants? | Real vs 200 size-matched masked samples |
| RQ4 | Does the guarantee hold inside groups? | Conformal selection, pooled vs Mondrian |
| RQ5 | When to buy more information? | Random, near-cutoff and EVI policies; information ladder |

## 3. Version history

| Version | What changed | Why |
|---|---|---|
| v1 | Feasibility: tiers A0–Full, AUC per tier, simple AE | Check the idea works on Home Credit |
| v2 | Added "instinct layer", expert panel, consistency features, adversarial retraining | Try to beat the full model; none helped (kept as negative results) |
| v3 | Exact Shapley over 16 subsets; masking test; conformal guarantee; first buying policies; CRMS replication | Move from "more data helps" to "cost of missing data" |
| v4 | Merged calibrated PD scale with one cutoff for buying; cross-fitted calibration; EVI policy; information ladder; seeds; same-risk incidence; out-of-time CRMS | v3 buying collapsed because the bought group kept the wrong cutoff |
| v4.1 | CRMS column mapping + leak check (A0 AUC 0.79 → 0.717); recursive search for `feature_definitions.csv`; `goods_at_target` metric; down-payment rule fix | v4 CRMS form tier leaked history; EVI lead on HC was partly a bad-rate difference |

## 4. Final results (v4.1)

### Home Credit Default Risk

- AUC: A0 0.712, A+ 0.764, B 0.727, C 0.764, Full 0.787. Benchmark-grade model 0.795.
- AE of the form-only lender at 3 / 5 / 7% bad rate: 35.5 / 16.1 / 3.5% of good borrowers.
- Goods approved at 5%: form only 74.9%, logistic scorecard with all data 85.4%, XGBoost with all data 88.4%. Information adds 13.5 points; the better model adds 3.0.
- Shapley share of AUC gain: external score 47.5%, bureau 22.4%, behaviour 20.2%, earlier applications 9.9%.
- Same true risk: under-25s lose 26.8 ± 1.2% vs over-50s 8.6 ± 0.2%. With a credit history the gap shrinks to 7.5 vs 4.5%.
- Masking: real no-bureau applicants default more (10.3 vs 7.8%) and are worse calibrated (ECE 0.0071 vs 0.0025).
- Guarantee: pooled rule gives 7.4% bad rate for under-25s and 5.5% for the partial cohort (target 5%). Per-pattern (Mondrian) rule brings partial to 5.1% at a cost of 3.5 points of approvals.
- Buying at 20% queried: EVI closes 52.1% of the gap, near-cutoff 50.1%, random 25.9%. Over resamples EVI and near-cutoff tie (52.1 vs 51.1).
- Ladder: 85.9% goods at spend 0.014 per applicant vs ~81.8% for direct buying; best net value 613 vs 601 per 1,000.

### CRMS (out-of-time)

- AUC: A0 0.717, A+ 0.724, B 0.799, C 0.834, Full 0.836.
- AE at 3 / 5 / 7%: 37.7 / 17.6 / 3.1%.
- Shapley: bureau 45.5%, earlier applications 26.1%, behaviour 25.5%, external 2.9%.
- Same true risk: under-25s 36.4% vs over-50s 9.6%.
- Masking: real no-bureau AUC 0.744 vs masked 0.805; ECE 0.019 vs 0.007.
- Buying: EVI 63.6% vs near-cutoff 51.3%, winning in 5 of 5 resamples.
- Ladder: no gain, because the cheap source (external score) is weak here.
- Drift: test weeks default less (2.7%) than calibration weeks (3.85%).

## 5. What the results mean

1. Missing information costs more approvals than a weaker model does.
2. The loss falls on the young, even at the same true risk.
3. Masking is too kind: real thin-file applicants are harder than masked ones.
4. One pooled guarantee hides groups where it fails; per-pattern rules fix most of it.
5. Smart buying beats random buying. EVI helps most when sources differ a lot in value (CRMS). A cheap-first ladder helps only when the cheap source is strong (Home Credit).

## 6. Limitations

- Labels exist only for approved loans (no reject inference).
- Home Credit label is "payment difficulty", not 90 days past due.
- Natural thin cohort on Home Credit is small (2,470).
- Query costs are assumed, not real prices.
- CRMS uses a 35% sample and shows drift across weeks.

## 7. Directions

- Reject inference or bounds for unlabelled refused applicants.
- Real data prices from a bureau or partner lender.
- Larger CRMS sample; drop the latest weeks to test drift.
- Learn the buying policy with a fairness constraint by age.
- Use cases: thin-file lending at microfinance institutions; deciding which bureau pulls to pay for; auditing whether a scorecard's guarantee holds for young applicants.

## 8. Submission checklist

- [ ] Fill author names, affiliations, funding, contributions, AI-use statement.
- [ ] Check every reference (volume, pages; initials for Yang & Vasistha 2026).
- [ ] Add the GitHub link in the paper and on the website.
- [ ] Move to the target journal template (Decision Support Systems first choice).
- [ ] Write the cover letter.
