package com.wooSeok.devdesk.service;

import com.wooSeok.devdesk.domain.entity.Project;
import com.wooSeok.devdesk.domain.entity.Ticket;
import com.wooSeok.devdesk.domain.entity.User;
import com.wooSeok.devdesk.domain.enums.TicketStatus;
import com.wooSeok.devdesk.dto.request.AssignTicketRequest;
import com.wooSeok.devdesk.dto.request.CreateTicketRequest;
import com.wooSeok.devdesk.dto.request.UpdateTicketRequest;
import com.wooSeok.devdesk.dto.response.TicketResponse;
import com.wooSeok.devdesk.exception.InvalidStatusTransitionException;
import com.wooSeok.devdesk.exception.OptimisticLockException;
import com.wooSeok.devdesk.exception.ResourceNotFoundException;
import com.wooSeok.devdesk.repository.ProjectRepository;
import com.wooSeok.devdesk.repository.TicketRepository;
import com.wooSeok.devdesk.repository.UserRepository;
import com.wooSeok.devdesk.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

@Service
@RequiredArgsConstructor
public class TicketService {

    private final TicketRepository ticketRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditLogService auditLogService;

    @Transactional
    public TicketResponse createTicket(CreateTicketRequest request, String callerEmail) {
        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + request.getProjectId()));

        User reporter = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + callerEmail));

        User assignee = null;
        if (request.getAssigneeId() != null) {
            assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getAssigneeId()));
        }

        Ticket ticket = Ticket.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .status(TicketStatus.OPEN)
                .priority(request.getPriority())
                .project(project)
                .reporter(reporter)
                .assignee(assignee)
                .build();

        Ticket saved = ticketRepository.saveAndFlush(ticket);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "tickets", key = "#id")
    public TicketResponse getTicketById(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));
        return toResponse(ticket);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getAllTickets(Long projectId, TicketStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());

        if (projectId != null && status != null) {
            return ticketRepository.findByProjectIdAndStatus(projectId, status, pageable)
                    .map(this::toResponse);
        } else if (projectId != null) {
            return ticketRepository.findByProjectId(projectId, pageable)
                    .map(this::toResponse);
        } else if (status != null) {
            return ticketRepository.findByStatus(status, pageable)
                    .map(this::toResponse);
        } else {
            return ticketRepository.findAll(pageable)
                    .map(this::toResponse);
        }
    }

    @Transactional
    @Caching(evict = {
            @CacheEvict(value = "tickets", key = "#id"),
            @CacheEvict(value = "project-stats", allEntries = true)
    })
    public TicketResponse updateTicket(Long id, UpdateTicketRequest request, String callerEmail) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));
        if(!Objects.equals(request.getVersion(), ticket.getVersion())) throw new OptimisticLockException();

        if (request.getTitle() != null) ticket.setTitle(request.getTitle());
        if (request.getDescription() != null) ticket.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            if (!ticket.getStatus().canTransitionTo(request.getStatus())) {
                throw new InvalidStatusTransitionException(ticket.getStatus(), request.getStatus());
            }
            User changedBy = userRepository.findByEmail(callerEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + callerEmail));
            auditLogService.log(
                    ticket,
                    changedBy.getId(),
                    "status",
                    ticket.getStatus().name(),
                    request.getStatus().name()
            );
            ticket.setStatus(request.getStatus());
        }
        if (request.getPriority() != null) ticket.setPriority(request.getPriority());

        if (request.getAssigneeId() != null
                && (ticket.getAssignee() == null || !ticket.getAssignee().getId().equals(request.getAssigneeId()))) {
            User assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getAssigneeId()));
            User changedBy = userRepository.findByEmail(callerEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + callerEmail));

            auditLogService.log(
                    ticket,
                    changedBy.getId(),
                    "assignee",
                    ticket.getAssignee() != null ? ticket.getAssignee().getName() : "unassigned",
                    assignee.getName()
            );
            ticket.setAssignee(assignee);
        }

        try {
            return toResponse(ticketRepository.saveAndFlush(ticket));
        } catch (ObjectOptimisticLockingFailureException e) {
            throw new OptimisticLockException();
        }
    }

    @Caching(evict = {
            @CacheEvict(value = "tickets", key = "#ticketId"),
            @CacheEvict(value = "project-stats", allEntries = true)
    })
    @Transactional
    public TicketResponse assignTicket(Long ticketId, AssignTicketRequest request, String callerEmail) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));

        User oldAssignee = ticket.getAssignee();

        User assignee = userRepository.findById(request.getAssigneeId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getAssigneeId()));
        User changedBy = userRepository.findByEmail(callerEmail)
                        .orElseThrow(() -> new ResourceNotFoundException("User not found: " + callerEmail));
        ticket.setAssignee(assignee);

        auditLogService.log(
                ticket,
                changedBy.getId(),
                "assignee",
                oldAssignee != null ? oldAssignee.getName() : "unassigned",
                assignee.getName()
        );

        return toResponse(ticketRepository.saveAndFlush(ticket));
    }

    @Caching(evict = {
            @CacheEvict(value = "tickets", key = "#id"),
            @CacheEvict(value = "project-stats", allEntries = true)
    })
    @Transactional
    public void deleteTicket(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));
        auditLogRepository.deleteByTicketId(id);
        ticketRepository.delete(ticket);
    }

    private TicketResponse toResponse(Ticket ticket) {
        return TicketResponse.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .status(ticket.getStatus())
                .priority(ticket.getPriority())
                .projectName(ticket.getProject().getName())
                .reporterName(ticket.getReporter().getName())
                .assigneeName(ticket.getAssignee() != null ? ticket.getAssignee().getName() : null)
                .assigneeId(ticket.getAssignee() != null ? ticket.getAssignee().getId() : null)
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .version(ticket.getVersion())
                .build();
    }
}