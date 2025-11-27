function getBankBalance(items: any[]): number {
    if (!items || items.length === 0) {
        return 0;
    }
    const bankItems = items.filter(item => item.account_type === 'Bank');
    return bankItems.reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);
}

export function calculateCashFlow(currentMonthItems: any[], previousMonthItems: any[]) {
    const openingBalance = getBankBalance(previousMonthItems);
    const closingBalance = getBankBalance(currentMonthItems);
    const netCashFlow = closingBalance - openingBalance;

    return {
        openingBalance,
        closingBalance,
        netCashFlow,
    };
} 