package com.wooSeok.devdesk.service;

import com.wooSeok.devdesk.domain.entity.User;
import com.wooSeok.devdesk.domain.enums.Role;
import com.wooSeok.devdesk.dto.request.ChangePasswordRequest;
import com.wooSeok.devdesk.dto.request.CreateUserRequest;
import com.wooSeok.devdesk.dto.response.UserResponse;
import com.wooSeok.devdesk.exception.*;
import com.wooSeok.devdesk.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    private User testUser;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L)
                .email("test@devdesk.com")
                .password("hashedPassword")
                .name("Test User")
                .role(Role.ADMIN)
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    void loadUserByUsername_returnsUserWithRolePrefixedAuthority() {
        when(userRepository.findByEmail("test@devdesk.com")).thenReturn(Optional.of(testUser));

        UserDetails details = userService.loadUserByUsername("test@devdesk.com");

        assertThat(details.getUsername()).isEqualTo("test@devdesk.com");
        assertThat(details.getPassword()).isEqualTo("hashedPassword");
        assertThat(details.getAuthorities())
                .extracting(GrantedAuthority::getAuthority)
                .containsExactly("ROLE_ADMIN");
    }

    @Test
    void loadUserByUsername_unknownEmail_throws(){
        when(userRepository.findByEmail("missing@devdesk.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.loadUserByUsername("missing@devdesk.com")).isInstanceOf(UsernameNotFoundException.class);
    }

    @Test
    void createUser_success() {
        CreateUserRequest request = new CreateUserRequest();
        request.setEmail("test@devdesk.com");
        request.setPassword("password123");
        request.setName("Test User");

        when(userRepository.existsByEmail(request.getEmail())).thenReturn(false);
        when(passwordEncoder.encode(request.getPassword())).thenReturn("hashedPassword");
        when(userRepository.save(any(User.class))).thenReturn(testUser);

        UserResponse response = userService.createUser(request);

        assertThat(response.getEmail()).isEqualTo("test@devdesk.com");
        assertThat(response.getName()).isEqualTo("Test User");

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getRole()).isEqualTo(Role.REPORTER);
    }

    @Test
    void createUser_duplicateEmail_throwsException() {
        CreateUserRequest request = new CreateUserRequest();
        request.setEmail("test@devdesk.com");
        request.setPassword("password123");
        request.setName("Test User");

        when(userRepository.existsByEmail(request.getEmail())).thenReturn(true);

        assertThatThrownBy(() -> userService.createUser(request))
                .isInstanceOf(DuplicateEmailException.class)
                .hasMessageContaining("test@devdesk.com");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void getUserById_success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        UserResponse response = userService.getUserById(1L);

        assertThat(response.getId()).isEqualTo(1L);
        assertThat(response.getEmail()).isEqualTo("test@devdesk.com");
    }

    @Test
    void getUserById_notFound_throwsException() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getUserById(99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("99");
    }

    @Test
    void getAllUsers_returnsAllUsers() {
        when(userRepository.findAll()).thenReturn(List.of(testUser));

        List<UserResponse> responses = userService.getAllUsers();

        assertThat(responses).hasSize(1);
        assertThat(responses.get(0).getEmail()).isEqualTo("test@devdesk.com");
    }

    @Test
    void deleteUser_success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        userService.deleteUser(1L);

        verify(userRepository).delete(testUser);
    }

    @Test
    void deleteUser_notFound_throwsException() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.deleteUser(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void changePassword_success() {
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("oldPass");
        request.setNewPassword("newPass");

        when(userRepository.findByEmail("test@devdesk.com")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("oldPass", "hashedPassword")).thenReturn(true);
        when(passwordEncoder.encode("newPass")).thenReturn("newHashed");

        userService.changePassword("test@devdesk.com", request);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getPassword()).isEqualTo("newHashed");
    }

    @Test
    void changePassword_wrongCurrentPassword_throws(){
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("incorrectPassword");
        request.setNewPassword("newPass");

        when(userRepository.findByEmail("test@devdesk.com")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("incorrectPassword", "hashedPassword")).thenReturn(false);

        assertThatThrownBy(() -> userService.changePassword("test@devdesk.com", request))
                .isInstanceOf(InvalidCurrentPasswordException.class);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changePassword_samePassword_throws(){
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("oldPass");
        request.setNewPassword("oldPass");

        when(userRepository.findByEmail("test@devdesk.com")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("oldPass", "hashedPassword")).thenReturn(true);

        assertThatThrownBy(() -> userService.changePassword("test@devdesk.com", request))
        .isInstanceOf(SamePasswordException.class);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changePassword_demoAccount_throws() {
        ReflectionTestUtils.setField(userService, "demoLockedEmails", List.of("dev@devdesk.dev"));
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("password123");
        request.setNewPassword("newPassword456");

        assertThatThrownBy(() -> userService.changePassword("dev@devdesk.dev", request))
                .isInstanceOf(DemoAccountLockedException.class);
        verify(userRepository, never()).save(any());
    }
}