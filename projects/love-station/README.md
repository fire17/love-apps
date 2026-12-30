# Love Station

Open eleven offline demos, follow a fictional ride through Agent Wayz Love or serve a local game of Snake.

[Love Apps](https://github.com/fire17/love-apps) · [Language](https://github.com/fire17/Love/tree/love/love) · [Revision pins](VERSIONS.txt)

## Start

Clone the catalog and switch to this folder. The offline gallery works immediately. For the launcher, check out the pinned public dependencies at the paths below.

```sh
git clone --branch lab https://github.com/fire17/love-apps.git
cd love-apps/projects/love-station
git clone https://github.com/fire17/Love.git Projects/Love
git -C Projects/Love checkout --detach 9c04ae620c2a44c3a39ce76f8a5c1d1110c2d225
git clone https://github.com/fire17/agent-wayz-love.git Agent-Wayz
git -C Agent-Wayz checkout --detach aefaf24d10520bc1a674026bafaea640a7e0fa80
git clone https://github.com/fire17/love_snake.git Projects/Snake
git -C Projects/Snake checkout --detach a01155184e386d5d01aefe7b0d1097d3bda904bd
```

Open START-HERE.html for the Hebrew guide. With Node 22+ and Python 3.12 or 3.13, run `node station.cjs map` for the example or `node station.cjs snake` for the loopback game. Ctrl+C stops the server. [SDK and native builds](README.txt)

## For agents

Use the examples in Gallery and the pinned projects. Keep real journals out of this checkout.
