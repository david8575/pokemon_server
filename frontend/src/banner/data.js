// Saved local-server responses only; the banners never call the API while playing.
// Regenerate matchup.json / pokedex.json with tools/extract_banner_data.py.
import recommend from '../../public/banner-assets/response.json';
import matchup from '../../public/banner-assets/matchup.json';
import pokedex from '../../public/banner-assets/pokedex.json';

export const bannerData = {battle: recommend.data, matchup, pokedex};
