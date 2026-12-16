package com.expensetracker.dto;

import com.expensetracker.entity.TransactionType;
import java.math.BigDecimal;

public record CategoryTotalResponse(
        String category,
        TransactionType type,
        BigDecimal total
) {
}
