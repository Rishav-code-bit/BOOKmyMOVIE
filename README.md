# NOIR

A movie discovery and cinema seat-preview demo built with plain HTML, CSS, and JavaScript. The local Node server proxies the TMDB now-playing catalog for India; the TMDB token stays on the server.

## Run locally

Requires Node.js 20.6 or newer.

1. Copy the environment template:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Edit `.env` and set `TMDB_READ_ACCESS_TOKEN` using the API Read Access Token from [TMDB API settings](https://www.themoviedb.org/settings/api).
3. Start the server:

   ```powershell
   node .\server.js
   ```

4. Open <http://127.0.0.1:4173/>.

The `.env` file is excluded from Git. Never commit or share the token.

## Data and limitations

- Movie titles, posters, genres, release years, and ratings come from TMDB's Now Playing API with region `IN`.
- Theater choices, showtimes, seat availability, and prices are sample data. TMDB does not provide cinema schedules or ticket inventory; a separate ticketing provider integration is needed for live booking.
- Seat preview imagery is representative, not a live render for each individual seat.
- This product uses the TMDB API but is not endorsed or certified by TMDB.

The auditorium photo is by [Adhitya Sibikumar](https://unsplash.com/@adhitya_2505) on Unsplash.
