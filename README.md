# Simple Scope

A personal market intelligence app that monitors semiconductor and tech stocks for specific sell triggers, built to remove guesswork and emotion from the decision to exit a position.

## What it does

Simple Scope tracks three sell triggers:

1. **Earnings misses or revenue guidance shortfalls** at major semiconductor and big tech companies
2. **Federal Reserve hawkish pivot** — rising dot-plot median, voting split shifting toward hikes, or explicit inflation acknowledgment from officials
3. **Forward P/E valuations breaching the 50–60x range** for the sector

It also tracks buy-side conditions and key macro indicators (oil price, 10-year treasury yield, VIX, inflation expectations, HY credit spreads, earnings proximity risk, and AI IPO pipeline activity), alongside individual P/E multiples for a watchlist including Nvidia, AMD, Intel, ASML, Broadcom, Marvell, Lam Research, Applied Materials, and Micron.

Every indicator includes an AI-generated rationale (plain-English explanation of why it matters) and a dynamic hypothetical (what the current real value actually implies right now), grounded in live web search data at scan time.

## Why it exists

Most market data tools show you everything and make you decide what matters. Simple Scope inverts that: it's built around a specific, pre-defined set of conditions, and only surfaces something when one of those conditions is actually met — with a plain-English explanation of why, not just a number.

## Tech

- **Next.js 16** app with TypeScript and Tailwind
- Server-side API route calling the Anthropic API (claude-sonnet-4-6) with web search enabled
- 2-hour server-side cache to control API costs
- Validates JSON parsability before caching to avoid serving broken responses
- Two-column dashboard with trigger cards, macro indicator rows, watchlist P/E gauges, and buy conditions checklist

## Status

Running locally with a working dashboard and live AI scan integration. Next steps: deploy to production, add source citations, and build a custom stock/ETF checker so users can input their own tickers.
