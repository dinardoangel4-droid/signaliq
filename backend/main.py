from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import requests
import os
import anthropic

load_dotenv()

app = FastAPI()

# Allow React frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FINNHUB_API_KEY = os.getenv("FINNHUB_API_KEY")
NEWS_API_KEY = os.getenv("NEWS_API_KEY")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")


# ── Helper functions ──────────────────────────────────────────

def get_stock_quote(symbol: str):
    """Get current price and change from Finnhub"""
    url = f"https://finnhub.io/api/v1/quote?symbol={symbol}&token={FINNHUB_API_KEY}"
    response = requests.get(url)
    data = response.json()
    return {
        "price": data.get("c", 0),
        "change": data.get("d", 0),
        "change_pct": data.get("dp", 0),
    }


def get_rsi(symbol: str):
    """Get RSI technical indicator from Finnhub"""
    url = f"https://finnhub.io/api/v1/indicator?symbol={symbol}&resolution=D&indicator=rsi&timeperiod=14&token={FINNHUB_API_KEY}"
    response = requests.get(url)
    data = response.json()
    rsi_values = data.get("rsi", [])
    if rsi_values:
        return round(rsi_values[-1], 2)
    return 50  # default neutral


def get_analyst_ratings(symbol: str):
    """Get analyst buy/hold/sell ratings from Finnhub"""
    url = f"https://finnhub.io/api/v1/stock/recommendation?symbol={symbol}&token={FINNHUB_API_KEY}"
    response = requests.get(url)
    data = response.json()
    if data and len(data) > 0:
        latest = data[0]
        return {
            "buys": latest.get("buy", 0) + latest.get("strongBuy", 0),
            "holds": latest.get("hold", 0),
            "sells": latest.get("sell", 0) + latest.get("strongSell", 0),
        }
    return {"buys": 0, "holds": 0, "sells": 0}


def get_company_name(symbol: str):
    """Get company name from Finnhub"""
    url = f"https://finnhub.io/api/v1/stock/profile2?symbol={symbol}&token={FINNHUB_API_KEY}"
    response = requests.get(url)
    data = response.json()
    return data.get("name", symbol)


def get_news(symbol: str):
    """Get latest news headlines from NewsAPI"""
    url = f"https://newsapi.org/v2/everything?q={symbol}+stock&sortBy=publishedAt&pageSize=5&apiKey={NEWS_API_KEY}"
    response = requests.get(url)
    data = response.json()
    articles = data.get("articles", [])
    news = []
    for article in articles[:4]:
        news.append({
            "title": article.get("title", ""),
            "source": article.get("source", {}).get("name", ""),
            "url": article.get("url", ""),
            "publishedAt": article.get("publishedAt", ""),
        })
    return news


def get_ai_summary(symbol: str, name: str, price: float, change_pct: float, rsi: float, ratings: dict, news: list):
    """Generate a rule-based summary (AI upgrade available with Anthropic credits)"""
    total = ratings["buys"] + ratings["holds"] + ratings["sells"]
    buy_ratio = ratings["buys"] / total if total > 0 else 0

    # RSI insight
    if rsi >= 70:
        rsi_text = f"RSI at {rsi} indicates overbought conditions — a short-term pullback is possible."
    elif rsi <= 30:
        rsi_text = f"RSI at {rsi} suggests oversold conditions — a bounce may be on the horizon."
    else:
        rsi_text = f"RSI at {rsi} sits in neutral territory with no extreme signals."

    # Price momentum
    if change_pct >= 2:
        momentum_text = f"{symbol} is showing strong bullish momentum, up {change_pct}% today."
    elif change_pct <= -2:
        momentum_text = f"{symbol} is under selling pressure, down {abs(change_pct)}% today."
    else:
        momentum_text = f"{symbol} is trading relatively flat, with a modest {change_pct}% move today."

    # Analyst sentiment
    if buy_ratio >= 0.7:
        analyst_text = f"Analyst consensus is strongly bullish with {ratings['buys']} buy ratings."
    elif buy_ratio >= 0.5:
        analyst_text = f"Analysts lean bullish with {ratings['buys']} buys vs {ratings['sells']} sells."
    else:
        analyst_text = f"Analyst sentiment is mixed — monitor closely before making a move."

    return f"{momentum_text} {rsi_text} {analyst_text} (Upgrade to Elite for full AI deep dive analysis.)"


def calculate_sentiment(rsi: float, ratings: dict, change_pct: float):
    """Calculate overall sentiment score 0-100"""
    score = 50  # start neutral

    # RSI contribution (max +/- 20 points)
    if rsi >= 70:
        score += 10
    elif rsi >= 55:
        score += 20
    elif rsi <= 30:
        score -= 10
    elif rsi <= 45:
        score -= 20

    # Analyst ratings contribution (max +/- 20 points)
    total = ratings["buys"] + ratings["holds"] + ratings["sells"]
    if total > 0:
        buy_ratio = ratings["buys"] / total
        if buy_ratio >= 0.7:
            score += 20
        elif buy_ratio >= 0.5:
            score += 10
        elif buy_ratio <= 0.3:
            score -= 20
        elif buy_ratio <= 0.5:
            score -= 10

    # Price change contribution (max +/- 10 points)
    if change_pct >= 3:
        score += 10
    elif change_pct >= 1:
        score += 5
    elif change_pct <= -3:
        score -= 10
    elif change_pct <= -1:
        score -= 5

    score = max(0, min(100, score))  # clamp between 0-100

    # Label
    if score >= 75:
        label = "Strong Buy"
    elif score >= 60:
        label = "Bullish"
    elif score >= 40:
        label = "Neutral"
    elif score >= 25:
        label = "Bearish"
    else:
        label = "Strong Sell"

    return score, label


# ── API Routes ────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "SignalIQ backend is running!"}


@app.get("/analyze/{symbol}")
def analyze_stock(symbol: str):
    symbol = symbol.upper().strip()

    try:
        # Fetch all data in parallel
        quote = get_stock_quote(symbol)
        rsi = get_rsi(symbol)
        ratings = get_analyst_ratings(symbol)
        name = get_company_name(symbol)
        news = get_news(symbol)

        # Validate we got real data
        if quote["price"] == 0:
            raise HTTPException(status_code=404, detail=f"Stock symbol '{symbol}' not found")

        # Calculate sentiment
        sentiment_score, sentiment_label = calculate_sentiment(rsi, ratings, quote["change_pct"])

        # Get AI summary
        ai_summary = get_ai_summary(
            symbol, name,
            quote["price"], quote["change_pct"],
            rsi, ratings, news
        )

        return {
            "symbol": symbol,
            "name": name,
            "price": quote["price"],
            "change": quote["change"],
            "changePct": quote["change_pct"],
            "sentiment": sentiment_score,
            "sentimentLabel": sentiment_label,
            "rsi": rsi,
            "analystRating": sentiment_label,
            "analystScore": round(ratings["buys"] / max((ratings["buys"] + ratings["holds"] + ratings["sells"]), 1) * 5, 1),
            "buys": ratings["buys"],
            "holds": ratings["holds"],
            "sells": ratings["sells"],
            "news": news,
            "aiSummary": ai_summary,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing {symbol}: {str(e)}")


# ── Stripe Payment Routes ─────────────────────────────────────

import stripe
from fastapi import Request

stripe.api_key = os.getenv("STRIPE_SECRET_KEY")

PRICE_IDS = {
    "pro": "price_1TALxDGGHOgyCwVnSDF2q6eN",
    "elite": "price_1TALxDGGHOgyCwVnMx7S1fFW",
}

@app.post("/create-checkout-session")
async def create_checkout_session(request: Request):
    try:
        body = await request.json()
        tier = body.get("tier", "pro")

        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            mode="subscription",
            line_items=[{
                "price": PRICE_IDS[tier],
                "quantity": 1,
            }],
            success_url="http://localhost:3000?upgrade=success",
            cancel_url="http://localhost:3000?upgrade=cancelled",
        )
        return {"url": session.url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/create-price")
async def create_price(request: Request):
    """Helper to create Stripe prices for your products"""
    try:
        # Pro plan - $19/month
        pro_product = stripe.Product.create(name="SignalIQ Pro")
        pro_price = stripe.Price.create(
            product=pro_product.id,
            unit_amount=1900,
            currency="usd",
            recurring={"interval": "month"},
        )

        # Elite plan - $49/month
        elite_product = stripe.Product.create(name="SignalIQ Elite")
        elite_price = stripe.Price.create(
            product=elite_product.id,
            unit_amount=4900,
            currency="usd",
            recurring={"interval": "month"},
        )

        return {
            "pro_price_id": pro_price.id,
            "elite_price_id": elite_price.id,
            "message": "Copy these price IDs into your PRICE_IDS in main.py!"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
