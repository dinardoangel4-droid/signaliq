import stripe
import os
from dotenv import load_dotenv

load_dotenv()
stripe.api_key = os.getenv("STRIPE_SECRET_KEY")

pro = stripe.Product.create(name="SignalIQ Pro")
pro_price = stripe.Price.create(
    product=pro.id,
    unit_amount=1900,
    currency="usd",
    recurring={"interval": "month"},
)

elite = stripe.Product.create(name="SignalIQ Elite")
elite_price = stripe.Price.create(
    product=elite.id,
    unit_amount=4900,
    currency="usd",
    recurring={"interval": "month"},
)

print("PRO PRICE ID:", pro_price.id)
print("ELITE PRICE ID:", elite_price.id)