# Who should the bank call first?

Ranking a bank's marketing prospects with a PyTorch neural network, and checking honestly whether it beats simpler models. My individual project for MGSC 673 (deep learning) in McGill's Master of Management in Analytics, fall 2026.

- **Read it in the browser:** [antoninlaf.github.io/code/bank-calls](https://antoninlaf.github.io/code/bank-calls/) (the full notebook with its saved outputs and charts)
- **The short version, with the reasoning:** [the project page on my portfolio](https://antoninlaf.github.io/#/p/bankcalls)
- **The notebook file:** [`bank-calls-ranking.ipynb`](bank-calls-ranking.ipynb)

## The result

With a budget of 20% of each month's list, the network's ranking reaches 581 subscribers over the test period, against about 389 for random calling. Logistic regression, gradient boosted trees and a one-line rule of thumb do about as well. The limit was the information in the inputs, not the network.

## Where to look

About 1,000 lines of Python in 47 code cells. If you only have a few minutes:

| Section | What it shows |
|---|---|
| 2.7 Leakage audit | Every input checked against one question: does the bank know this before the campaign starts? |
| 2.9 Chronological split | Train on past campaigns, test on later ones. The success rate moves from 6% to 46% across the split. |
| 4.3 and 4.4 | A model that only knows the calendar scores well on the usual metric. I replace it with a within-month metric (`within_month_pr_auc`, `top_within_month`). |
| 5.1 and 5.2 | The network (`MLP`) and the training loop (`train_model`): mini-batches, weighted loss, early stopping on the within-month score. |
| 6. Experiments | 21 configurations: inputs, loss weighting, size, regularization, learning rate, optimizer, embeddings, seeds and ensembling, each averaged over 3 seeds. |
| 7.4 Bootstrap | How much of the difference between models is luck. |
| 7.7 Calibration | Why the scores are a ranking and not probabilities. |
| 8. Using the model | Targeting simulation, profit under stated assumptions, who gets selected, permutation importance, error analysis. |

## Running it

```
pip install -r requirements.txt
jupyter notebook bank-calls-ranking.ipynb
```

The notebook downloads the data itself (UCI Bank Marketing, 41,188 calls) into `data/`, fixes its random seeds, and writes charts to `figures/` and the trained model to `models/`. The saved run took 5.6 minutes on a CPU. Results may vary slightly across machines and library versions.

## Data

Moro, S., Rita, P., and Cortez, P. (2014). Bank Marketing [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5K306

The dataset is not in this repository.

## Use of AI tools

Following the professor’s recommendation to use AI tools to support our learning, I used Claude (Anthropic) and ChatGPT (OpenAI) as learning assistants throughout the project. They helped me challenge my assumptions, clarify concepts, organize my work, and debug Python code. I assessed their suggestions and remain responsible for the analytical choices, interpretation of results, and final report.
