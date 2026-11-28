# ShoppingSpree: `make` sets everything up and starts backend + Expo in one go.
# Ctrl+C stops both.

BACKEND := backend
MOBILE := mobile
VENV := $(BACKEND)/.venv
# Mac LAN IP (Wi-Fi first, then Ethernet), so the phone can reach the API.
IP := $(shell ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo localhost)

.PHONY: dev setup backend mobile test reset-db images demo clean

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

$(BACKEND)/shoppingspree.db: | $(VENV)
	cd $(BACKEND) && .venv/bin/python scripts/import_kaggle.py

$(BACKEND)/.env:
	cp $(BACKEND)/.env.example $@
	@echo ">> backend/.env : MOLLIE_API_KEY (achat), optionnelle"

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

# Demo catalogue with photos extracted from the Kaggle archive (served by the API, no CDN).
images: | $(VENV)
	cd $(BACKEND) && .venv/bin/python scripts/fetch_kaggle_images.py

# Fictional users, friends and chats for the jury: log in as demo / demo1234.
demo: | $(VENV)
	cd $(BACKEND) && .venv/bin/python scripts/seed_demo.py

clean:
	rm -rf $(VENV) $(BACKEND)/shoppingspree.db $(MOBILE)/node_modules
