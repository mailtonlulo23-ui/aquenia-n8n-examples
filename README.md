# Five n8n workflows for data review

Turn a report into a list of decisions. Try any workflow with the included fictional data. Each uses a manual trigger, an Edit Fields node and two JavaScript Code nodes. There are no scheduled runs, network calls or credentials in these files.

| Download a workflow | What to look for | Matching Apify example |
| --- | --- | --- |
| [JSON import review](workflows/json-import.json) | Review rows 2–6 and keep row 1 as a candidate. | [Duplicate audit](https://apify.com/empirical_ray/aquenia-dataset-dedup-audit/examples/find-duplicate-ids-in-json-before-database-import) |
| [SKU changes](workflows/inventory.json) | Prioritize the A1 sellout and B1 restock. Keep the 15% price drop with A1. | [Catalog comparison](https://apify.com/empirical_ray/aquenia-catalog-price-stock/examples/track-sku-price-drops-and-restocks-between-inventory-exports) |
| [RSS reading list](workflows/newsletter.json) | Get one new story. Remove repeated URLs across reports in one run. | [Feed filter](https://apify.com/empirical_ray/aquenia-rss-news-filter/examples/remove-duplicate-rss-headlines-for-a-daily-newsletter) |
| [Link repair queue](workflows/link-repair.json) | Check source 2 for a 404 and leave source 1 alone. | [URL status](https://apify.com/empirical_ray/aquenia-broken-link-checker/examples/find-broken-https-links-before-publishing-a-website) |
| [Daily OHLC audit](workflows/candle-audit.json) | Check calendar gaps and minimum history before analysis. | [Candle validator](https://apify.com/empirical_ray/aquenia-daily-ohlc-audit/examples/check-bitstamp-daily-candles-before-a-crypto-backtest) |

## Try two shop checks on sample data

Can you explain an $8 difference in a vendor payout? Can you tell a missing stock record from a sellout? Try these short examples before buying any tools. The numbers are fictional.

[Try the free booth calculator and inventory example in your browser](https://aquenia-shop-tools.brightninja8.chatgpt.site/). No customer files or account required.

### Check a booth statement

Paste this into a new n8n Code node in **Run Once for All Items** mode after a Manual Trigger. Amounts are in US cents. The sample uses a single commission rate applied to total sales after refunds, rounded once.

```js
const payout = net => net - Math.round(net * 12 / 100) - 4000 - 500;
const yourSales = 27500, storeSales = 27000, refunds = 2500, received = 16700;
const expected = payout(yourSales - refunds);
const statement = payout(storeSales - refunds);
return [{ json: {
  expected, received,
  difference: expected - received,
  explainedBySales: expected - statement,
  stillToCheck: statement - received
} }];
```

You expected $175 and received $167. A $5 difference in recorded sales explains $4.40 after commission. Check the remaining $3.60 against the statement dates and deductions. A gap alone does not establish an error.

### Check a stock export

| SKU | Earlier stock | Latest stock | What to check |
| --- | ---: | ---: | --- |
| CUP-03 | 4 | 0 | Reported out of stock. Check the last movement. |
| BAG-11 | 5 | No row | Check the scope of the export before changing stock. |
| CLAY-12 | 0 | 5 | Confirm the restock. |

The free [inventory workflow](workflows/inventory.json) prioritizes exceptions in a comparison report. Use it when you already have a compatible report. To generate one from JSON, see the [Apify catalog example](https://apify.com/empirical_ray/aquenia-catalog-price-stock/examples/track-sku-price-drops-and-restocks-between-inventory-exports). Hosted runs can incur a fee.

**Optional offline tools from AQUENIA.** We sell [Booth Check, $12](<https://aquenia.gumroad.com/l/aquenia-booth-check?utm_source=github&utm_medium=referral&utm_campaign=shop_examples>) for comparing sales, refunds and payments and [Stock Check, $19](<https://aquenia.gumroad.com/l/aquenia-stock-check?utm_source=github&utm_medium=referral&utm_campaign=shop_examples>) for comparing two inventory CSVs by SKU. Both include practice files. The examples in this repository are free and work independently of either purchase.

## Check a stock import before overwriting quantities

Two rows say that SKU B has different quantities. Which one should you import? Keep both out of the import until you can check the source. An identical copy of SKU A needs a different treatment.

Try this locally, with no account. Import [JSON import review](workflows/json-import.json) in n8n. Open **Example report** in JSON mode, paste the following object and run the workflow manually.

```json
{"report":{"records":5,"keepRows":[1],"reviewRequired":true}}
```

The last node returns `REVIEW`. Row 1 is a candidate. Rows 2, 3, 4 and 5 need attention. This workflow reads a report. It does not write to your inventory.

<details>
<summary>Where did that report come from? See the raw inventory and why each row was flagged.</summary>

```json
{
  "records": [
    {"sku": "A", "qty": 0},
    {"sku": "A", "qty": 0},
    {"sku": "B", "qty": 4},
    {"sku": "B", "qty": 9},
    {"sku": "C", "qty": "3"}
  ],
  "key": "sku",
  "required": ["qty"],
  "types": {"qty": "number"}
}
```

| Row | What happened | What to check |
| --- | --- | --- |
| 1 | Valid quantity of zero | Keep the first copy as a candidate. |
| 2 | Exact duplicate | Avoid counting A twice. |
| 3 and 4 | Same SKU, conflicting values | Check both rows against your source. |
| 5 | Text in a numeric field | Check the export type before converting. |

The report above shows the three fields this workflow needs. Use the original row order. An issue sample can omit the first row in a conflict, so compare every position with `keepRows`.

</details>

To check your own batch, the optional [AQUENIA duplicate audit on Apify](https://apify.com/empirical_ray/aquenia-dataset-dedup-audit) accepts up to 5,000 JSON records. The hosted service can cost money and AQUENIA may earn revenue. Check the current price and send only authorized fields. Put the raw input in the Actor, then copy its single dataset item into the workflow as the value of `report`. The local example above needs no paid run.

## Try one in n8n

1. Open a workflow file above and download the raw JSON. You can also download the repository ZIP from the Code menu and extract it.
2. Create an empty workflow in n8n. Choose **Import from File**, select that JSON file and run the workflow manually. See [n8n's import guide](https://docs.n8n.io/workflows/export-import/).
3. Open the last node to inspect the result. The two notes on the canvas explain the expected output and limitations.
4. To use your own data, open **Example report** and replace the value of `report` with a report object or a nonempty array of report objects. Keep the outer JSON object. Use the same field names and types as the example.

For instance, this input gives a review list containing only row 2 in **JSON import review**.

```json
{"report":{"records":3,"keepRows":[1,3],"reviewRequired":true}}
```

These workflows process existing reports. Raw listings, feed URLs, CSV files and unprocessed records need to be checked first. If you already have a compatible dataset in n8n, connect its items directly to the first Code node in a copy of the workflow. Each item must be one report. The RSS workflow combines reports into one reading list. The others return one result per report.

## Optional data sources and costs

AQUENIA makes these examples and the linked [Apify Actors](https://apify.com/empirical_ray). We can earn revenue from eligible runs. The workflows work independently of Apify. Running a hosted Actor separately can cost money, even when it finds no changes. Check its current price before running it. For an existing Apify result, use the JSON row from the default dataset.

Use only data you may process. The workflow runner may retain execution data. Review links, titles and suggested actions before using them. The candle example checks data quality and places no orders.

## Check the examples locally

With Node.js 24, run `node test.cjs` from this folder. This executes the included Code node JavaScript, checks the sample results and exercises invalid inputs, repeated runs and edge cases. Review files before running them. The script does not require npm packages.

To check the inventory workflow, remove a SKU from the newer export before producing the report. The workflow should return `CHECK_COVERAGE`. A missing row can mean an incomplete export. It does not prove that the product sold out.
