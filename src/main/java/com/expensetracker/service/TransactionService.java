package com.expensetracker.service;

import com.expensetracker.dto.TransactionRequest;
import com.expensetracker.dto.TransactionResponse;
import com.expensetracker.entity.Category;
import com.expensetracker.entity.Transaction;
import com.expensetracker.entity.User;
import com.expensetracker.repository.CategoryRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public TransactionService(
            TransactionRepository transactionRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public TransactionResponse create(String username, TransactionRequest request) {
        User user = findUser(username);
        Category category = resolveCategory(request.category());

        Transaction transaction = new Transaction();
        transaction.setUser(user);
        applyRequest(transaction, request, category);

        return toResponse(transactionRepository.save(transaction));
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getAll(String username) {
        User user = findUser(username);
        return transactionRepository.findAllByUserIdOrderByDateDescIdDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TransactionResponse getById(String username, Long id) {
        Transaction transaction = findOwnedTransaction(username, id);
        return toResponse(transaction);
    }

    @Transactional
    public TransactionResponse update(String username, Long id, TransactionRequest request) {
        Transaction transaction = findOwnedTransaction(username, id);
        Category category = resolveCategory(request.category());
        applyRequest(transaction, request, category);

        return toResponse(transactionRepository.save(transaction));
    }

    @Transactional
    public void delete(String username, Long id) {
        Transaction transaction = findOwnedTransaction(username, id);
        transactionRepository.delete(transaction);
    }

    private Transaction findOwnedTransaction(String username, Long id) {
        User user = findUser(username);
        return transactionRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new EntityNotFoundException("Transaction not found: " + id));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + username));
    }

    private Category resolveCategory(String rawCategoryName) {
        String normalized = rawCategoryName.trim();
        if (normalized.isEmpty()) {
            throw new IllegalArgumentException("Category cannot be blank");
        }
        return categoryRepository.findByNameIgnoreCase(normalized)
                .orElseGet(() -> categoryRepository.save(new Category(normalized)));
    }

    private void applyRequest(Transaction transaction, TransactionRequest request, Category category) {
        transaction.setAmount(request.amount());
        transaction.setType(request.type());
        transaction.setCategory(category);
        transaction.setDate(request.date());
        transaction.setNote(request.note() != null ? request.note().trim() : null);
    }

    private TransactionResponse toResponse(Transaction transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getAmount(),
                transaction.getType(),
                transaction.getCategory().getName(),
                transaction.getDate(),
                transaction.getNote());
    }
}
