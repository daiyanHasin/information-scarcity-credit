# The Cost of Missing Information in Credit Scoring

Measuring how many creditworthy borrowers are refused only because a lender lacks information, who they are, and when a lender should buy more data. Evidence from two public Home Credit datasets.

**Author:** Md. Sakib Hasan

## Main findings

| # | Finding | Home Credit | CRMS (split over time) |
|---|---|---|---|
| 1 | Good borrowers refused by a form-only lender (avoidable exclusion), strict / middle / loose bad-rate target | 35.5% / 16.1% / 3.5% | 37.7% / 17.6% / 3.1% |
| 2 | Approvals gained from full information vs from a better model (5% bad rate) | 13.5 vs 3.0 points | AUC 0.717 → 0.836 with information |
| 3 | Good borrowers lost at the same true risk, under 25 vs over 50 (3 seeds) | 26.8% vs 8.6% | 36.4% vs 9.6% |
| 4 | Real no-bureau applicants vs masked (hidden-data) applicants, calibration error | 0.0071 vs 0.0025 | 0.019 vs 0.007 |
| 5 | Information ladder (external score first, then bureau) at spend 0.014 per applicant | 85.9% of good borrowers approved, vs ~81.8% for direct buying | No gain (cheap source is weak) |

## Repository layout

```
information-scarcity-credit/
├── README.md                     this file
├── CONTEXT.md                    full project context, paste into a new AI chat to continue
├── paper/
│   ├── cost_of_missing_information_credit_scoring.pdf   manuscript (journal format)
│   ├── main.tex                  LaTeX source (pdflatex)
│   └── figures/                  figure PDFs used by main.tex
├── notebooks/
│   ├── 01_home_credit_default_risk.ipynb   main study (executed, with outputs)
│   └── 02_crms_replication.ipynb           out-of-time replication (executed)
├── results/
│   ├── results_home_credit.xlsx  every table of the final run, one sheet per analysis
│   └── results_crms.xlsx
├── docs/
│   ├── RESEARCH_RECORD.md        how the study evolved (v1 → v4.1), all results, open issues
│   ├── STUDY_GUIDE.md            every concept and result explained in plain words
│   ├── credit_risk_primer.html   interactive primer on credit risk (open in a browser)
│   └── archive/research_plan_v1_v2.md   original feasibility plan and early results
└── website/                      static project site (deploy to Vercel)
```

## Reproducing the results

1. Download both datasets from Kaggle:
   - [Home Credit Default Risk](https://www.kaggle.com/competitions/home-credit-default-risk/data)
   - [Home Credit – Credit Risk Model Stability](https://www.kaggle.com/competitions/home-credit-credit-risk-model-stability/data) (include `feature_definitions.csv`)
2. Put them in Google Drive as `My Drive/Home Credit Default Risk` and `My Drive/Home Credit CRMS`.
3. Open the notebooks in Google Colab (free tier is enough, T4 GPU recommended) and run the cells in order. Every expensive step is cached to Drive, so a run can stop and resume.
4. Results are written to `_cache/results_v41.xlsx` (Home Credit) and `_cache_v41/results_v41.xlsx` (CRMS). The copies in `results/` are from the final run.

Settings such as bad-rate targets, query costs, seeds and the CRMS sample size are in Cell 1 of each notebook.

## Website

`website/` is a static site with no build step needed for deployment.

- **Vercel:** import the repository, set *Root Directory* to `website`, framework preset *Other*, no build command. Or run `npx vercel` inside `website/`.
- **Local preview:** `cd website && python3 -m http.server 8000`.
- **Changing styles:** the site uses Tailwind CSS compiled to `assets/styles.css`. After editing classes, rebuild with
  `npx tailwindcss@3 -c tailwind.config.js -i assets/tailwind.input.css -o assets/styles.css --minify`.
- Interactive charts read the real results from `assets/data.js`.

## Citation

```bibtex
@unpublished{hasan2026scarcity,
  title  = {The Cost of Missing Information in Credit Scoring: Measuring Avoidable
            Exclusion of Creditworthy Borrowers and Deciding When to Buy More Data},
  author = {Hasan, Md. Sakib and others},
  year   = {2026},
  note   = {Manuscript under review}
}
```

## Data and licence

The datasets belong to Home Credit Group and are distributed through Kaggle under the competition rules; they are not included here. Code in this repository may be reused with attribution.
