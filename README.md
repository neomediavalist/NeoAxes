[![Stand With Ukraine](./banner2-direct.svg)](https://stand-with-ukraine.pp.ua/)

# <img src="icon.svg" alt="" width="32" height="32"> NeoAxes

**Where do you actually stand politically?** NeoAxes is a free political values quiz that places you on 14 independent axes instead of a single left–right line, then shows the ideologies, states, leaders and parties closest to you.

**Try it:** https://neomediavalist.github.io/NeoAxes/

## Features

- **Quiz:** 168 statements in three lengths: Quick (28), Standard (56) and Deep (112). There is also a custom mode where you set the axes by hand.
- **14 axes:** Economy, Power, Freedom, Culture, World, Theocracy, Piety, Ecology, Technology, Rule, Force, Praxis, Identity and Equality, each scored on its own.
- **Religion:** pick from 9 faiths, which shape the wording and the matching.
- **Result page:** axis profile, closest ideologies, political compass, values, ideal government, ideological timeline, a world map of compatible states, and where you disagree most.
- **Sharing:** the result lives in its link, and can be downloaded as a vertical or horizontal image.
- **Catalogues:** 285 ideologies in 12 families, 449 states (206 present-day, 243 historical), the 50 US states, 847 leaders and 185 parties, each with its own page.
- **Private:** everything runs in your browser. No accounts, no tracking, and the developer doesn't receive or store your data anywhere.

## Running it locally

It is a static site with no build step and no dependencies. Serve the folder with any web server (opening `index.html` directly won't work, because the pages use JavaScript modules):

```bash
npm start
```

Then open http://localhost:8765.

## Development

- `npm test` runs the tests for the data and the scoring.
- `npm run sitemap` rebuilds `sitemap.xml` after adding ideologies, states, leaders or parties.

All content lives in `data.js`, and the scoring in `score.js`.

## License

NeoAxes is licensed under [CC BY-NC-SA 4.0](LICENSE): you can share and adapt it for non-commercial purposes, as long as you give credit and share alike. Flags, portraits and logos come mostly from Wikimedia Commons and keep their own licenses; each image's page links to its source.

NeoAxes was inspired by the 12 Axes test, but it isn't a fork: the code, axes, statements, ideologies and scores are all original.

## Support

NeoAxes is and will stay free. If you'd like to say thanks, see the [support page](https://neomediavalist.github.io/NeoAxes/support.html).
