# food-delivery-demo

A small food delivery app: choose a restaurant, fill a cart, apply a coupon, place an order and see all orders. It is the sample app for Spawnr, which shows two versions of an app side by side for every pull request.

There is no login and no real payment. The cart is kept in a cookie. The Orders page shows every order, because the app does not know who placed it.

## The intentional coupon bug

**The `main` branch has a bug on purpose. Do not fix it there.** The coupon `SAVE10` is accepted, but its 10% discount is not applied. The branch `fix-coupon` has the fix, so Spawnr has a real difference to show.

| Order of Rs 1,000 with `SAVE10` | Subtotal | Discount | Total |
| --- | --- | --- | --- |
| `main` | 1000 | 0 | 1000 |
| `fix-coupon` | 1000 | 100 | 900 |

The discount is calculated in `backend/src/pricing.ts`.

## Run it

You need Docker Desktop and Node.js 22.13 or newer.

1. Open Docker Desktop.
2. Run `npm run setup`.
3. Copy `.env.example` to `.env` and fill it in.
4. Run `npm start`.
5. Open <http://localhost:3000>.

| Part | Address on your computer |
| --- | --- |
| App | <http://localhost:3000> |
| Backend | <http://localhost:5001/api/health> |
| PostgreSQL | `localhost:5435` |

The backend uses port 5000 inside its container. On the Mac it is 5001, because macOS often uses port 5000 for AirPlay.

## Check the coupon

Do this on `main`, then again on `fix-coupon`:

1. Run `git switch main` (or `git switch fix-coupon`).
2. Run `npm run reset`, then `npm start`. The reset deletes all local orders.
3. Open <http://localhost:3000>, choose Karachi Biryani House and add Family Biryani (Rs 1,000) once.
4. Open the cart, enter `SAVE10` and choose Apply. The app says that the coupon is accepted.
5. Choose Place order. The Orders page shows the saved order.
6. Run `npm run orders` to see the same order in the database.

Compare the numbers with the table above.

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | Installs everything |
| `npm start` | Builds and starts the app |
| `npm stop` | Stops the app and keeps the data |
| `npm run reset` | Stops the app and deletes the local data |
| `npm run orders` | Prints the saved orders from the database |
| `npm test` | Runs all tests |
| `npm run check` | Checks types and lint |

## Folders

- `frontend/`: React pages, served by nginx
- `backend/`: Express API, with the database migrations in `backend/db/migrations/`
- `db/seed.sql`: the test data
- `spawnr.yml`: tells Spawnr how to run this app
- `.github/workflows/spawnr-build.yml`: builds the images for Spawnr on every PR and on every push to `main`. Each tag is the full commit ID and holds an ARM and an Intel image
