package com.expensetracker.entity;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum TransactionType {
    INCOME,
    EXPENSE;

    @JsonCreator
    public static TransactionType fromValue(String value) {
        if (value == null) {
            return null;
        }
        return TransactionType.valueOf(value.trim().toUpperCase());
    }
}
