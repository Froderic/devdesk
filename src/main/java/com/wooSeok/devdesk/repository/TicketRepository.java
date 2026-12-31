package com.wooSeok.devdesk.repository;

import com.wooSeok.devdesk.domain.entity.Ticket;
import com.wooSeok.devdesk.domain.enums.TicketStatus;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;


public interface TicketRepository extends JpaRepository<Ticket, Long> {
    Page<Ticket> findAll(Pageable pageable);
    Page<Ticket> findByProjectIdAndStatus(Long projectId, TicketStatus status, Pageable pageable);
    Page<Ticket> findByProjectId(Long projectId, Pageable pageable);
    Page<Ticket> findByStatus(TicketStatus status, Pageable pageable);
    long countByProjectId(Long projectId);

    @Query("""
        SELECT new com.wooSeok.devdesk.repository.StatusCount(t.status, COUNT(t))
        FROM Ticket t
        WHERE t.project.id = :projectId
        GROUP BY t.status
        """)
    List<StatusCount> countByStatusForProject(@Param("projectId") Long projectId);

}


