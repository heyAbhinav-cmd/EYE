from fastapi import APIRouter

router = APIRouter()

_org_config = {
    "orgName": "Coffee Commercial",
    "orgSlug": "coffee-commercial",
    "industry": "Retail / E-Commerce",
    "primaryDomain": "coffeecommercial.com",
    "additionalDomains": [],
    "socialHandles": {
        "twitter": "@CoffeeCommercial",
        "linkedin": "coffee-commercial",
    },
    "brandKeywords": ["Coffee Commercial", "CoffeeCo", "CC Shop"],
    "executiveNames": ["James Okafor", "Sarah Chen"],
    "operationalIPRanges": ["10.0.0.0/8", "192.168.1.0/24"],
    "publicIPs": ["203.0.113.10", "198.51.100.5"],
    "platformName": "EYE",
    "platformTagline": "by Abhinav Kadam",
}


@router.get("/config")
def get_config():
    return _org_config


@router.patch("/config")
def update_config(body: dict):
    _org_config.update(body)
    return _org_config
