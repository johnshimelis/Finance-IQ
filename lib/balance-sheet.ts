type Bucket = { section: 'Assets' | 'Liabilities' | 'Equity'; sub: string; abbrev: string; notation: '+' | '-' }

const MAP: Record<string, Bucket> = {
  Bank:         { section: 'Assets',      sub: 'Current Assets',       abbrev: 'CASH', notation: '+' },
  AcctRec:      { section: 'Assets',      sub: 'Current Assets',       abbrev: 'AR',   notation: '-' },
  OthCurrAsset: { section: 'Assets',      sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  UBR:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'UBR',  notation: '+' },
  INV:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'INV',  notation: '+' },
  WIP:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'WIP',  notation: '+' },
  FixedAsset:   { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },
  IA:           { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'IA',   notation: '+' },
  ONCA:         { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'ONCA', notation: '+' },

  AcctPay:      { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'AP',   notation: '-' },
  CC:           { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'CC',   notation: '-' },
  STD:          { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'STD',  notation: '-' },
  TL:           { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'TL',   notation: '-' },
  DeferRevenue: { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'DR',   notation: '-' },
  OthCurrLiab:  { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'OCL',  notation: '-' },

  LTD:          { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD',  notation: '-' },
  DTAX:         { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'DTAX', notation: '-' },
  ONCL:         { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'ONCL', notation: '-' },    

  Equity:       { section: 'Equity',      sub: 'Equity',               abbrev: 'OEQ',  notation: '-' },
}

const EXCLUDE_TYPES = ['COGS'];

export function calculateBalanceSheet(items: any[]) {
    if (!items || items.length === 0) {
        return { error: "No financial data provided for balance sheet calculation." };
    }

    const balanceSheetItems = items.filter(i => i.statement === 'Balance Sheet' && !EXCLUDE_TYPES.includes(i.account_type));

    const ni = items.find(x => x.statement === 'Net Income');
    if (ni) {
        balanceSheetItems.push({ ...ni, account_type: 'NI_SUM', account_name: 'Net Income', account_number: ni.account_number });
        balanceSheetItems.push({ ...ni, account_type: 'NI_SUM2', account_name: 'Net Income (Income Statement)', account_number: ni.account_number });
    }
  
    const re = items.find(x => x.statement === 'Retained Earnings');
    if (re) {
        balanceSheetItems.push({ ...re, account_type: 'RE_SUM', account_name: 'Retained Earnings', account_number: re.account_number });
    }

    const assets = balanceSheetItems.filter(item => {
        const type = item.account_type;
        return MAP[type]?.section === 'Assets' || (item.account_number && item.account_number.toString().startsWith('1'));
    });
  
    const liabilities = balanceSheetItems.filter(item => {
        const type = item.account_type;
        return MAP[type]?.section === 'Liabilities' || (item.account_number && item.account_number.toString().startsWith('2'));
    });
  
    const equity = balanceSheetItems.filter(item => {
        const type = item.account_type;
        return MAP[type]?.section === 'Equity' || 
               type === 'NI_SUM' || 
               type === 'NI_SUM2' || 
               type === 'RE_SUM' || 
               (item.account_number && item.account_number.toString().startsWith('3') && !(item.account_number >= 3000 && item.account_number < 4000));
    });

    const sumBalances = (itemsToSum: any[]) => itemsToSum.reduce((sum, item) => sum + parseFloat(item.balance || 0), 0);

    const currentAssets = assets.filter(item => {
        const type = item.account_type;
        return MAP[type]?.sub === 'Current Assets' || (item.account_number && item.account_number >= 1000 && item.account_number < 2000);
    });

    const nonCurrentAssets = assets.filter(item => {
        const type = item.account_type;
        return MAP[type]?.sub === 'Non-current Assets' || (item.account_number && item.account_number >= 2000 && item.account_number < 3000);
    });

    const currentLiabilities = liabilities.filter(item => {
        const type = item.account_type;
        return MAP[type]?.sub === 'Current Liabilities' || (item.account_number && item.account_number >= 3000 && item.account_number < 4000);
    });

    const nonCurrentLiabilities = liabilities.filter(item => {
        const type = item.account_type;
        return MAP[type]?.sub === 'Non-current Liabilities' || (item.account_number && item.account_number >= 4000 && item.account_number < 5000);
    });

    const assetsTotal = sumBalances(assets);
    const currentAssetsTotal = sumBalances(currentAssets);
    const nonCurrentAssetsTotal = sumBalances(nonCurrentAssets);

    const liabilitiesTotal = sumBalances(liabilities);
    const currentLiabilitiesTotal = sumBalances(currentLiabilities);
    const nonCurrentLiabilitiesTotal = sumBalances(nonCurrentLiabilities);

    const equityTotal = sumBalances(equity);

    const liabilitiesAndEquityTotal = liabilitiesTotal + equityTotal;

const groupByType = (itemsToGroup: any[]) => {
        const result: Record<string, { total: number, accounts: any[] }> = {};
        const aggregationMaps: Record<string, Map<string, { account_name: string; account_type: string; account_number?: string; balance: number }>> = {};

        itemsToGroup.forEach(item => {
            const type = item.account_type || 'UNSPECIFIED';
            const amount = parseFloat(item.balance || 0);

            if (!result[type]) {
                result[type] = { total: 0, accounts: [] };
                aggregationMaps[type] = new Map();
            }

            result[type].total += amount;

            const accountName = item.account_name || type || 'Unknown Account';
            const accountNumber = item.account_number;
            const key = `${accountName}::${accountNumber ?? ''}`;
            const map = aggregationMaps[type];

            let aggregate = map.get(key);
            if (!aggregate) {
                aggregate = {
                    account_name: accountName,
                    account_type: type,
                    account_number: accountNumber,
                    balance: 0,
                };
                map.set(key, aggregate);
            }

            aggregate.balance += amount;
        });

        Object.entries(aggregationMaps).forEach(([type, map]) => {
            const accounts = Array.from(map.values())
                .map(account => ({
                    account_name: account.account_name,
                    account_type: account.account_type,
                    account_number: account.account_number,
                    balance: Number(account.balance.toFixed(2)),
                }))
                .filter(account => Math.abs(account.balance) > 1e-9)
                .sort((a, b) => {
                    if (a.account_name === b.account_name) {
                        return (a.account_number || '').toString().localeCompare((b.account_number || '').toString());
                    }
                    return a.account_name.localeCompare(b.account_name);
                });

            result[type].accounts = accounts;
            result[type].total = Number(result[type].total.toFixed(2));
        });

        return result;
    };

    const equityBreakdown = groupByType(equity);
    const sortedEquityKeys = Object.keys(equityBreakdown).sort((a, b) => {
      if (a === 'RE_SUM') return -1;
      if (b === 'RE_SUM') return 1;
      if (a === 'NI_SUM') return -1;
      if (b === 'NI_SUM') return 1;
      if (a === 'NI_SUM2') return -1;
      if (b === 'NI_SUM2') return 1;
      return a.localeCompare(b);
    });

    const sortedEquityBreakdown: Record<string, { total: number, accounts: any[] }> = {};
    for (const key of sortedEquityKeys) {
        sortedEquityBreakdown[key] = equityBreakdown[key];
    }

    return {
        totals: {
            assets: assetsTotal,
            currentAssets: currentAssetsTotal,
            nonCurrentAssets: nonCurrentAssetsTotal,
            liabilities: liabilitiesTotal,
            currentLiabilities: currentLiabilitiesTotal,
            nonCurrentLiabilities: nonCurrentLiabilitiesTotal,
            equity: equityTotal,
            liabilitiesAndEquity: liabilitiesAndEquityTotal,
        },
        breakdown: {
            assets: {
                current: groupByType(currentAssets),
                nonCurrent: groupByType(nonCurrentAssets),
            },
            liabilities: {
                current: groupByType(currentLiabilities),
                nonCurrent: groupByType(nonCurrentLiabilities),
            },
            equity: sortedEquityBreakdown,
        },
    };
} 