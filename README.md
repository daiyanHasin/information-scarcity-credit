# The Cost of Missing Information in Credit Scoring

This project measures how many good borrowers are refused because a lender lacks information, who they are, and when a lender should buy more data. It uses two public Home Credit datasets.

## Main findings

| Finding | Home Credit | CRMS (split over time) |
|---|---|---|
| Good borrowers refused by a form-only lender but approved with full information (strict / middle / loose target) | 35.5% / 16.1% / 3.5% | 36.3% / 17.3% / 2.9% |
| The same loss after the lender uses all its free data (middle target) | 8.9% | 4.4% |
| AUC: form only / all free data / full information | 0.712 / 0.745 / 0.787 | 0.719 / 0.807 / 0.836 |
| Good borrowers lost at the same estimated risk, under 25 vs over 50 | 25.5% vs 8.8% | 37.1% vs 9.3% |
| Calibration error (ECE) of applicants with no bureau file vs similar borrowers with hidden history | 0.0069 vs 0.0027 | 0.0192 vs 0.0087 |
| Best gain from buying after all free data are used (net value per 1,000 applicants) | +30.5 (external scores) | No reliable gain |

On CRMS the external source holds tax-registry records, not external scores.

## Files

| File | Content |
|---|---|
| `index.html`, `assets/` | The website |
| `paper.pdf` | The manuscript |
| `01_home_credit_default_risk.ipynb` | Main study, with outputs |
| `02_crms_replication.ipynb` | Replication on CRMS, with outputs |
| `results_home_credit.xlsx`, `results_crms.xlsx` | Result tables. Sheets `A1_` and `A2_` hold the analyses with free data and similar borrowers |
| `docs/credit_risk_primer.html` | Interactive introduction to credit risk |

## Website on Vercel

Import the repository, keep the root directory as it is, choose the framework preset *Other*, and leave the build command empty.

To preview it on your computer, run `python3 -m http.server 8000` in this folder.

After changing styles, rebuild the CSS:

`npx tailwindcss@3 -c tailwind.config.js -i assets/tailwind.input.css -o assets/styles.css --minify`

## Reproducing the results

1. Download [Home Credit Default Risk](https://www.kaggle.com/competitions/home-credit-default-risk/data) and [Home Credit Credit Risk Model Stability](https://www.kaggle.com/competitions/home-credit-credit-risk-model-stability/data) from Kaggle.
2. Put them in Google Drive as `My Drive/Home Credit Default Risk` and `My Drive/Home Credit CRMS`.
3. Run the notebooks in Google Colab, cell by cell. A T4 GPU is recommended.

The datasets belong to Home Credit Group and are not included here.
