package com.expensetracker.controller;

import com.expensetracker.dto.TransactionRequest;
import com.expensetracker.dto.TransactionResponse;
import com.expensetracker.service.TransactionService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Exposes transaction creation and listing endpoints scoped to the authenticated user.
 */
@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionResponse addTransaction(
            Principal principal,
            @Valid @RequestBody TransactionRequest request) {
        return transactionService.create(principal.getName(), request);
    }

    @GetMapping
    public List<TransactionResponse> listTransactions(Principal principal) {
        return transactionService.getAll(principal.getName());
    }

    @GetMapping("/{id}")
    public TransactionResponse getTransaction(Principal principal, @PathVariable Long id) {
        return transactionService.getById(principal.getName(), id);
    }

    @PutMapping("/{id}")
    public TransactionResponse updateTransaction(
            Principal principal,
            @PathVariable Long id,
            @Valid @RequestBody TransactionRequest request) {
        return transactionService.update(principal.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTransaction(Principal principal, @PathVariable Long id) {
        transactionService.delete(principal.getName(), id);
    }
}
