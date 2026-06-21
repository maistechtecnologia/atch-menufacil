package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

/**
 * Grupo de extras de um produto (ex.: "Adicionais", "Molhos", "Coberturas").
 * Carrega regras de selecao (min/max/required) e a lista de extras filhos.
 */
@Getter
@Setter
@Entity
@Table(name = "extra_groups")
public class ExtraGroup extends BaseEntity {

    @Column(nullable = false)
    private String name;

    @Column(name = "min_select", nullable = false)
    private int minSelect = 0;

    @Column(name = "max_select", nullable = false)
    private int maxSelect = 1;

    /** Convencao: campo SEM prefixo {@code is} (Lombok strip + Spring Data property name). */
    @Column(nullable = false)
    private boolean required = false;

    @OneToMany(mappedBy = "extraGroup", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("displayOrder ASC")
    private List<Extra> extras = new ArrayList<>();

    /** Helper pra adicionar extra mantendo referencia bidirecional. */
    public void addExtra(Extra extra) {
        extras.add(extra);
        extra.setExtraGroup(this);
    }
}
