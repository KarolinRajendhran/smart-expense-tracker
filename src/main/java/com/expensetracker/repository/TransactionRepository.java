package com.expensetracker.repository;

import com.expensetracker.dto.CategoryTotalResponse;
import com.expensetracker.entity.Transaction;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    @EntityGraph(attributePaths = "category")
    List<Transaction> findAllByUserIdOrderByDateDescIdDesc(Long userId);

    @EntityGraph(attributePaths = "category")
    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    @Query("""
            SELECT new com.expensetracker.dto.CategoryTotalResponse(t.category.name, t.type, SUM(t.amount))
            FROM Transaction t
            WHERE t.user.id = :userId
              AND t.date BETWEEN :startDate AND :endDate
            GROUP BY t.category.name, t.type
            ORDER BY t.type ASC, t.category.name ASC
            """)
    List<CategoryTotalResponse> findCategoryTotalsByUserAndDateBetween(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
