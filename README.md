# KV Cache Estimator

A premium, Zed-inspired UI utility for estimating LLM weight memory and KV Cache growth across single and multi-GPU setups. 

## Features
- **Accurate Estimations**: Calculates weight memory and KV cache sizes dynamically based on the model's architecture.
- **Hugging Face Integration**: Simply input a Model ID and optional HF Token to fetch metadata.
- **Multi-GPU Scaling**: Select tensor parallel sizes (1x, 2x, 4x, 8x) to see memory spread.
- **vLLM Command Generation**: Automatically builds the perfect `docker run` command with `--tensor-parallel-size`, `--dtype`, and `--quantization` based on your inspector settings.
- **Persistent Preferences**: Your chosen settings, model, and GPU count save automatically via `localStorage`.

## Getting Started

1. Clone the repository.
2. Run `npm install` to grab all dependencies.
3. Start the Vite dev server with `npm run dev`.

### Exporting Settings
In the top right of the application header, click **Export JSON** to instantly download your current inference parameters, model selection, and GPU counts. Use this config payload for automated CI/CD deployment logic.

### Environment Setup (Optional)
If you don't want to enter your Hugging Face token into the UI each time (for gated models), you can set `VITE_HF_TOKEN` in an `.env` file at the root of the project:
```
VITE_HF_TOKEN=hf_your_token_here
```
