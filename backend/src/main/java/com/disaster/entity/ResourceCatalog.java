package com.disaster.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "resource_catalog")
public class ResourceCatalog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 100)
    private String category;

    @Column(nullable = false, length = 50)
    private String unit;

    @Column(length = 500)
    private String description;

    public ResourceCatalog() {}

    public ResourceCatalog(Long id, String name, String category, String unit, String description) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.unit = unit;
        this.description = description;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
