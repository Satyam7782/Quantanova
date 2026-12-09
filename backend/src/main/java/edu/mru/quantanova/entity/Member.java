package edu.mru.quantanova.entity;

import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "members")
public class Member extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id", nullable = false, unique = true)
    private MembershipApplication application;

    @Column(name = "membership_code", nullable = false, unique = true, length = 40)
    private String membershipCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 32)
    private MembershipCategory category = MembershipCategory.GENERAL;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 32)
    private MemberStatus status = MemberStatus.ACTIVE;

    @Column(name = "fee_required", nullable = false)
    private boolean feeRequired = false;

    @Column(name = "fee_paid", nullable = false)
    private boolean feePaid = false;

    @Column(name = "joined_date", nullable = false)
    private LocalDate joinedDate;

    @Column(name = "valid_until")
    private LocalDate validUntil;

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public MembershipApplication getApplication() { return application; }
    public void setApplication(MembershipApplication application) { this.application = application; }
    public String getMembershipCode() { return membershipCode; }
    public void setMembershipCode(String membershipCode) { this.membershipCode = membershipCode; }
    public MembershipCategory getCategory() { return category; }
    public void setCategory(MembershipCategory category) { this.category = category; }
    public MemberStatus getStatus() { return status; }
    public void setStatus(MemberStatus status) { this.status = status; }
    public boolean isFeeRequired() { return feeRequired; }
    public void setFeeRequired(boolean feeRequired) { this.feeRequired = feeRequired; }
    public boolean isFeePaid() { return feePaid; }
    public void setFeePaid(boolean feePaid) { this.feePaid = feePaid; }
    public LocalDate getJoinedDate() { return joinedDate; }
    public void setJoinedDate(LocalDate joinedDate) { this.joinedDate = joinedDate; }
    public LocalDate getValidUntil() { return validUntil; }
    public void setValidUntil(LocalDate validUntil) { this.validUntil = validUntil; }
}
