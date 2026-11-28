from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str = "sqlite:///./shoppingspree.db"
    mollie_api_key: str = ""  # test_... key from the Mollie dashboard; never ship it in the app
    media_dir: str = "./media"  # uploaded wardrobe photos


settings = Settings()
