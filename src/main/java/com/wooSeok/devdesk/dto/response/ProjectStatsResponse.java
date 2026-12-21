package com.wooSeok.devdesk.dto.response;

import lombok.*;

import java.io.Serializable;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor

public class ProjectStatsResponse implements Serializable {
    private Long total;
    private List<StatusCountResponse> byStatus;
}