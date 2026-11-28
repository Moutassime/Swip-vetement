# ShoppingSpree: `make` sets everything up and starts backend + Expo in one go.
# Ctrl+C stops both.

BACKEND := backend
MOBILE := mobile
VENV := $(BACKEND)/.venv
# Mac LAN IP (Wi-Fi first, then Ethernet), so the phone can reach the API.
IP := $(shell ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo localhost)

.PHONY: dev setup backend mobile test reset-db demo clean mollie-check mollie-pay

dev: setup
	@echo "API : http://$(IP):8000  (docs : http://$(IP):8000/docs)"
	@trap 'kill 0' INT TERM EXIT; \
	$(MAKE) --no-print-directory backend & \
	$(MAKE) --no-print-directory mobile

setup: $(VENV) $(BACKEND)/shoppingspree.db $(MOBILE)/node_modules $(BACKEND)/.env
	@echo "EXPO_PUBLIC_API_URL=http://$(IP):8000" > $(MOBILE)/.env

$(VENV):
	python3 -m venv $(VENV)
	$(VENV)/bin/pip install -q "fastapi[standard]" sqlalchemy pydantic-settings pytest ruff

# Re-imported when the catalogue code changes (e.g. after a git pull), not only when missing.
$(BACKEND)/shoppingspree.db: $(BACKEND)/app/providers.py $(BACKEND)/scripts/import_kaggle.py | $(VENV)
	cd $(BACKEND) && .venv/bin/python scripts/import_kaggle.py

$(BACKEND)/.env:
	cp $(BACKEND)/.env.example $@
	@echo ">> backend/.env : MOLLIE_API_KEY (achat), optionnelle. Vérifie-la avec : make mollie-check"

$(MOBILE)/node_modules:
	cd $(MOBILE) && npm install

backend:
	cd $(BACKEND) && .venv/bin/fastapi dev --host 0.0.0.0 --port 8000

mobile:
	cd $(MOBILE) && npx expo start -c

test:
	cd $(BACKEND) && .venv/bin/pytest -q && .venv/bin/ruff check .
	cd $(MOBILE) && npx tsc --noEmit && npx expo lint

# New tables/columns (no migrations in the hackathon): rebuild the SQLite file.
reset-db:
	rm -f $(BACKEND)/shoppingspree.db
	cd $(BACKEND) && .venv/bin/python scripts/import_kaggle.py

# Fictional users, friends and chats for the jury: log in as demo / demo1234.
demo: | $(VENV)
	cd $(BACKEND) && .venv/bin/python scripts/seed_demo.py

# Is the Mollie test key ready? Key present, test mode, at least one payment method enabled.
mollie-check: | $(VENV) $(BACKEND)/.env
	cd $(BACKEND) && .venv/bin/python scripts/mollie_check.py

# Same check, then creates a 1.00 EUR test payment and prints its page.
mollie-pay: | $(VENV) $(BACKEND)/.env
	cd $(BACKEND) && .venv/bin/python scripts/mollie_check.py --pay

clean:
	rm -rf $(VENV) $(BACKEND)/shoppingspree.db $(MOBILE)/node_modules
