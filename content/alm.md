## Overview

Audio-language models are LLMs that listen to and generate general audio: sound events, music and, where general audio models handle it, speech. Speech recognition, synthesis and spoken dialogue have their own page, [Speech](speech.html); works the two pages share are listed on both.

**One recipe, then scale.** Nearly all audio LLMs pair a Whisper-family or CLAP-style encoder with an adapter and an LLM, and since 2024 their gains come mainly from data scale, curricula and long-audio support rather than new architectures [@tang2023salmonn; @chu2024qwen2audio; @goel2025audio].

{{figure alm-arch | Diagram of an audio-language model: an audio encoder and adapter feed a Thinker LLM that writes text; a Talker turns its states into codec tokens that a codec decoder renders as speech; a CLAP audio-text encoder serves retrieval and zero-shot tagging | Hearing and speaking with one LLM. An audio encoder, usually Whisper-initialized or CLAP-style [@radford2022robust; @elizalde2022clap], and a small adapter feed a Thinker LLM that writes text [@tang2023salmonn; @chu2024qwen2audio]; in omni models a Talker turns its hidden states into speech tokens that a decoder streams as audio [@xu2025qwen25omni; @zeghidour2021soundstream; @defossez2022high]. Contrastive audio-text encoders (CLAP) also work on their own for retrieval and zero-shot tagging [@elizalde2022clap].}}

**Omni models fold audio into a general backbone.** The Thinker-Talker split, increasingly on mixture-of-experts backbones, became the 2025–2026 template for models that take text, images and audio and stream speech back, and these models report parity with single-modal models [@xu2025qwen25omni; @xu2025qwen3omni].

**Codecs and generation.** Codec design moved from bitrate toward semantic content and low frame rates, while continuous representations challenge discrete tokens [@zeghidour2021soundstream; @ye2024codec; @mousavi2024dasb; @rouard2025continuous]. Generation splits between language models over codec tokens and latent diffusion, and now reaches full-length songs [@copet2023simple; @liu2023audioldm; @yuan2025yue].

**Reasoning scores rise faster than listening.** RL with verifiable rewards lifts audio reasoning benchmarks, but part of the gain is text-side reasoning, and the hardest suites leave top models near 50–60% [@li2025reinforcement; @rouditchenko2025omnir1; @kumar2025mmaupro].
