package com.wooSeok.devdesk.repository;

import com.wooSeok.devdesk.domain.enums.TicketStatus;

public record StatusCount(TicketStatus status, Long count) {}