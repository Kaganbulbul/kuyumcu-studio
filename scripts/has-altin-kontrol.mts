import { fetchHasAltinSalesQuote } from "../src/lib/ozan-doviz.ts";
import { evaluatePrice } from "../src/lib/pricing.ts";

const quote = await fetchHasAltinSalesQuote();
const demoPrice = evaluatePrice({
  ...quote,
  weightMilligrams: 7000,
  purityMillesimal: 916,
  additionalMillesimal: 300,
});
console.log(JSON.stringify({ source: "Ozan Döviz HAS ALTIN /TL Satış", ...quote, demoPrice }, null, 2));
