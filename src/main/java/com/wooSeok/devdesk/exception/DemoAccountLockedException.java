package com.wooSeok.devdesk.exception;

public class DemoAccountLockedException extends RuntimeException {
    public DemoAccountLockedException() {
        super("Demo accounts can't change their password");
    }
}
