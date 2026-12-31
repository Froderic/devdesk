package com.wooSeok.devdesk.exception;

public class ProjectHasTicketsException extends RuntimeException{
    public ProjectHasTicketsException(Long ticketCount) {
        super("Project has " + ticketCount + " tickets; delete them first");
    }
}
