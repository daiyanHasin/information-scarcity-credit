# Study Guide — Every Concept and Result in Plain Words

For the author. Read this before talking to a supervisor or reviewer.

## 1. The study in one page

A lender decides who gets a loan. It sets a target: "at most 5% of the people I approve may default". With little information, the model is unsure, so it must refuse more people to stay under that target. Some of those refused people would have repaid. We call them **avoidably excluded**.

We train a model for every combination of information sources (16 in total). We compare each one to the full-information model at the same bad rate. We then ask: who is lost, does hiding data imitate real thin-file people, does the safety guarantee hold for every group, and when is it worth buying more data?

## 2. Credit basics

- **Borrower / applicant:** a person asking for a loan.
- **Default (bad):** the borrower fails to repay. **Good:** repays.
- **PD:** probability of default, the model's risk score.
- **Bad rate:** share of approved people who default. The lender fixes a target.
- **Cutoff:** the PD threshold. Below it you approve.
- **Thick file:** the person has a bureau record and earlier applications.
- **Partial:** only one of the two.
- **Thin file:** neither. The lender knows only the form.

## 3. The five information sources

| Code | Source | Example |
|---|---|---|
| APP | Application form | income, age, loan amount |
| EXT | External scores | scores bought from outside agencies |
| BUR | Credit bureau | past loans at other lenders |
| PREV | Earlier applications | past requests to Home Credit |
| BEH | Repayment behaviour | instalment and card history |

Tiers: **A0** = APP only, **A+** = APP+EXT, **B** = APP+PREV, **C** = APP+BUR+PREV+BEH, **Full** = all five.

## 4. Measures

- **AUC:** how well the model ranks bad above good. 0.5 = coin flip, 1.0 = perfect.
- **ECE:** calibration error. Small means "PD of 10%" really means 10% default.
- **Avoidable exclusion (AE):** share of good borrowers approved by the full model but refused by the limited model, at the same bad rate.
- **Goods at target:** share of all good borrowers approved when the bad rate is exactly at the target.
- **Net value:** goods − 4 × bads − cost of data bought.

## 5. Methods

- **XGBoost:** a strong tree model. One per information set.
- **Isotonic calibration:** turns raw scores into honest probabilities. Cross-fitted so a model never calibrates on its own data.
- **Exact Shapley values:** fair share of credit for each source, averaged over all orders in which sources can be added.
- **Same-risk incidence:** split people into 10 bands of full-information PD. Compare AE between ages inside each band. This removes "they are just riskier".
- **Masking test:** take thick-file people, hide their data, score them. Compare with real thin-file people using 200 size-matched samples.
- **Conformal selection:** a rule that approves people while keeping the bad rate under the target with a statistical guarantee. **Pooled** = one rule for all. **Mondrian** = one rule per group.
- **Buying policies:** start with the form. Pay to see more data for some applicants:
  - *random* — pick at random;
  - *near-cutoff* — pick those whose PD is close to the cutoff;
  - *EVI* — pick those where the expected value of the new information is largest.
- **Information ladder:** buy the cheap external score first, then the bureau only if still unsure.
- **Out-of-time split (CRMS):** train on early weeks, test on later weeks, like real life.

## 6. Results, one by one

1. **Information beats model choice.** Home Credit at 5%: form only approves 74.9% of good borrowers, all data 88.4%. A better model on the same data adds only 3 points.
2. **Many good people are lost.** At a strict 3% target, a form-only lender refuses about 36–38% of good borrowers that a full-data lender would approve.
3. **Which source matters depends on the market.** Home Credit: external scores carry half the value. CRMS: bureau carries the most.
4. **The young lose most, even at the same risk.** Under-25s lose about 3–4 times more than over-50s. A credit history narrows the gap a lot.
5. **Masking is too optimistic.** Real no-bureau people default more and are worse calibrated than masked ones.
6. **One guarantee does not fit all.** Pooled rule breaks for the young and partial-file groups. Per-pattern rules repair most of it.
7. **Smart buying pays.** Buying for 20% of applicants closes about half the gap (Home Credit) or two-thirds (CRMS with EVI). Random buying closes only a quarter.
8. **Ladder helps when the cheap source is strong.** Works on Home Credit, not on CRMS.

## 7. Likely reviewer questions

- **"Isn't this just 'more data → higher AUC'?"** No. We measure people lost at a fixed bad rate, who they are at the same risk, and how to buy data well.
- **"Labels exist only for approved loans."** True. Stated as a limitation. Both datasets are approved-only, so all tiers face the same bias.
- **"Why two datasets?"** CRMS is newer, larger and has a time order. The same pipeline gives the same story there.
- **"Costs are made up."** Yes, relative costs. We show results under a range of costs; ordering of policies stays the same.
- **"Is the age gap discrimination?"** We do not claim intent. Age is used only for audit, never in decisions. The point is that thin information falls on the young.
- **"Why is EVI not clearly better on Home Credit?"** There, being near the cutoff already captures most of the value. EVI wins when sources differ a lot in value.

## 8. Checklist before talking to anyone

- Know the 5 headline numbers in the README table.
- Know why v3 buying failed and how v4 fixed it (one PD scale, one cutoff).
- Know why CRMS A0 dropped from 0.79 to 0.717 (leak check).
- Know the limitations section by heart.
