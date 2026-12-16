package com.expensetracker.dto;

import java.math.BigDecimal;
import java.util.List;

public record SummaryResponse(
        int year,
        int month,
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal netTotal,
        List<CategoryTotalResponse> categoryTotals
) {
}
