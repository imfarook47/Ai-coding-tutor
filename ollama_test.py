import requests

response = requests.post(
    "http://localhost:11434/api/generate",
    json={
        "model": "phi3",
        "prompt": "Explain Python lists with examples",
        "stream": False
    }
)

print(response.json()["response"])