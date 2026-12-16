package com.expensetracker.service;

import com.expensetracker.dto.CategoryTotalResponse;
import com.expensetracker.dto.SummaryResponse;
import com.expensetracker.entity.TransactionType;
import com.expensetracker.entity.User;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SummaryService {

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public SummaryService(TransactionRepository transactionRepository, UserRepository userRepository) {
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public SummaryResponse getMonthlySummary(String username, Integer year, Integer month) {
        LocalDate now = LocalDate.now();
        int targetYear = year != null ? year : now.getYear();
        int targetMonth = month != null ? month : now.getMonthValue();

        if (targetMonth < 1 || targetMonth > 12) {
            throw new IllegalArgumentException("Month must be between 1 and 12");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + username));

        YearMonth yearMonth = YearMonth.of(targetYear, targetMonth);
        List<CategoryTotalResponse> categoryTotals = transactionRepository.findCategoryTotalsByUserAndDateBetween(
                user.getId(), yearMonth.atDay(1), yearMonth.atEndOfMonth());

        BigDecimal totalIncome = sumByType(categoryTotals, TransactionType.INCOME);
        BigDecimal totalExpense = sumByType(categoryTotals, TransactionType.EXPENSE);
        BigDecimal netTotal = totalIncome.subtract(totalExpense);

        return new SummaryResponse(
                targetYear,
                targetMonth,
                totalIncome,
                totalExpense,
                netTotal,
                categoryTotals);
    }

    private BigDecimal sumByType(List<CategoryTotalResponse> categoryTotals, TransactionType type) {
        return categoryTotals.stream()
                .filter(entry -> entry.type() == type)
                .map(CategoryTotalResponse::total)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
