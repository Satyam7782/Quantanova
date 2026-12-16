package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByStudentIdIgnoreCase(String studentId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByStudentIdIgnoreCase(String studentId);
    long countByRole(Role role);
    long countByRoleAndActiveTrue(Role role);
    List<User> findByActiveTrueAndRoleIn(Collection<Role> roles);
    List<User> findByActiveTrue();
    boolean existsByAvatarUrl(String avatarUrl);
    boolean existsByAvatarUrlAndIdNot(String avatarUrl, Long id);
}
