package com.wooSeok.devdesk.dto.response;

import com.wooSeok.devdesk.domain.enums.TicketStatus;
import lombok.*;

import java.io.Serializable;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor

public class ProjectStatsResponse implements Serializable {
    private Long total;
    private Map<TicketStatus, Long> byStatus;
}