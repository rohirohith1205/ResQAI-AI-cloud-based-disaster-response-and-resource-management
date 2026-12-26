package com.disaster.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_transactions")
public class InventoryTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "warehouse_id", nullable = false)
    private Warehouse warehouse;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "resource_id", nullable = false)
    private ResourceCatalog resource;

    @Column(name = "transaction_type", nullable = false, length = 50)
    private String transactionType; // STOCK_IN, STOCK_ADJUSTMENT, RESERVATION, DISPATCH, RESERVATION_RELEASE

    @Column(nullable = false)
    private long quantity;

    @Column(name = "previous_quantity", nullable = false)
    private long previousQuantity;

    @Column(name = "updated_quantity", nullable = false)
    private long updatedQuantity;

    @Column(name = "reference_type", length = 50)
    private String referenceType; // MANUAL, RESOURCE_REQUEST, DISPATCH

    @Column(name = "reference_id")
    private Long referenceId;

    @Column(name = "performed_by", length = 255)
    private String performedBy;

    @Column(length = 1000)
    private String reason;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public InventoryTransaction() {}

    public InventoryTransaction(Warehouse warehouse, ResourceCatalog resource,
                                String transactionType, long quantity,
                                long previousQuantity, long updatedQuantity,
                                String referenceType, Long referenceId,
                                String performedBy, String reason) {
        this.warehouse = warehouse;
        this.resource = resource;
        this.transactionType = transactionType;
        this.quantity = quantity;
        this.previousQuantity = previousQuantity;
        this.updatedQuantity = updatedQuantity;
        this.referenceType = referenceType;
        this.referenceId = referenceId;
        this.performedBy = performedBy;
        this.reason = reason;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Warehouse getWarehouse() { return warehouse; }
    public void setWarehouse(Warehouse warehouse) { this.warehouse = warehouse; }

    public ResourceCatalog getResource() { return resource; }
    public void setResource(ResourceCatalog resource) { this.resource = resource; }

    public String getTransactionType() { return transactionType; }
    public void setTransactionType(String transactionType) { this.transactionType = transactionType; }

    public long getQuantity() { return quantity; }
    public void setQuantity(long quantity) { this.quantity = quantity; }

    public long getPreviousQuantity() { return previousQuantity; }
    public void setPreviousQuantity(long previousQuantity) { this.previousQuantity = previousQuantity; }

    public long getUpdatedQuantity() { return updatedQuantity; }
    public void setUpdatedQuantity(long updatedQuantity) { this.updatedQuantity = updatedQuantity; }

    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }

    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

