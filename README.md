[![Stand With Ukraine](./banner2-direct.svg)](https://stand-with-ukraine.pp.ua/)

# <img src="icon.svg" alt="" width="32" height="32"> NeoAxes

**Where do you actually stand politically?** NeoAxes is a free political values quiz that places you on 20 independent axes instead of a single left–right line, then shows the ideologies, states, leaders and movements closest to you.

**Try it:** https://neomediavalist.github.io/NeoAxes/

## Features

- **Quiz:** 240 statements in three lengths: Quick (40), Standard (80) and Deep (160). There is also a custom mode where you set the axes by hand.
- **20 axes:** Economy, Power, Freedom, Culture, World, Theocracy, Piety, Ecology, Technology, Rule, Force, Praxis, Identity, Equality, Regime, Diversity, Land, Community, Method and Trade, each scored on its own.
- **Religion:** pick from 9 faiths, which shape the wording and the matching.
- **Issues:** an optional step on abortion, same-sex marriage, trans people, non-binary people, animals, the death penalty, guns and drugs. It works like the conflicts below, at half the weight. Both can be changed on the results page. The known sides and guesses are in `issues.js`. They also move the progressive–conservative scale of the compass, where guesses don't count.
- **Historical conflicts:** an optional step on eight wars of the past, from the French Revolution to the Cold War. It works like the issues, at the same weight. The known sides and the guesses are in `history.js`.
- **Conflicts:** an optional step on eight conflicts, which work like extra axes: agreeing raises your match with ideologies, people, states and movements, disagreeing lowers it. For ideologies, sides count a quarter as much as for the others (`IDEOLOGY_WEIGHT` in `filters.js`).
- **Priority regions:** 20 regions to pick from and put in order. Leaders, movements and states from there get a higher match, most of all from the first one; nobody is left out.
- **Result page:** axis profile, closest ideologies, political compass, values, ideal government, ideological timeline, a world map of compatible states, and where you disagree most.
- **Sharing:** the result lives in its link, and can be downloaded as a vertical or horizontal image.
- **Catalogues:** 624 ideologies in 14 families, 585 states (202 present-day, 383 historical), 211 autonomous regions (UK nations, US and Brazilian states, Canadian provinces, and regions and republics of Russia and other European countries), 1318 leaders and 586 movements (parties and similar organisations), each with its own page.
- **Private:** everything runs in your browser. No accounts, no tracking, and the developer doesn't receive or store your data anywhere.

## Running it locally

It is a static site with no build step and no dependencies. Serve the folder with any web server (opening `index.html` directly won't work, because the pages use JavaScript modules):

```bash
npm start
```

Then open http://localhost:8765.

## Development

- `npm test` runs the tests for the data and the scoring.
- `npm run sitemap` rebuilds `sitemap.xml` after adding ideologies, states, leaders or movements.

All content lives in `data.js`, and the scoring in `score.js`.

## License

NeoAxes is licensed under [CC BY-NC-SA 4.0](LICENSE): you can share and adapt it for non-commercial purposes, as long as you give credit and share alike. Flags, portraits and logos come mostly from Wikimedia Commons and keep their own licenses; each image's page links to its source.

NeoAxes was inspired by the 12 Axes test, but it isn't a fork: the code, axes, statements, ideologies and scores are all original.

## Support

NeoAxes is and will stay free. If you'd like to say thanks, see the [support page](https://neomediavalist.github.io/NeoAxes/support.html).
