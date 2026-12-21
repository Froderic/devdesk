package com.wooSeok.devdesk.dto.response;

import com.wooSeok.devdesk.domain.enums.TicketStatus;
import java.io.Serializable;

public record StatusCountResponse(TicketStatus status, Long count) implements Serializable {}