// Package auth хранит пользователей и выдаёт подписанные токены.
// Токен это id пользователя и срок жизни, подписанные HMAC-SHA256
package auth

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"net/mail"
	"strconv"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

var (
	ErrEmailTaken   = errors.New("такая почта уже зарегистрирована")
	ErrBadLogin     = errors.New("неверная почта или пароль")
	ErrBadToken     = errors.New("токен недействителен")
	ErrInvalidInput = errors.New("проверьте поля формы")
)

const tokenTTL = 7 * 24 * time.Hour

type User struct {
	ID    int64  `json:"id"`
	Email string `json:"email"`
	Name  string `json:"name"`
}

type Service struct {
	db     *sql.DB
	secret []byte
	now    func() time.Time
	dummy  []byte
}

func NewService(db *sql.DB, secret []byte) *Service {
	// хеш-пустышка нужен, чтобы вход с несуществующей почтой длился столько же, сколько с настоящей
	dummy, _ := bcrypt.GenerateFromPassword([]byte("sloyka"), bcrypt.DefaultCost)
	return &Service{db: db, secret: secret, now: time.Now, dummy: dummy}
}

func (s *Service) Register(ctx context.Context, email, name, password string) (User, error) {
	email = strings.TrimSpace(strings.ToLower(email))
	name = strings.TrimSpace(name)
	if _, err := mail.ParseAddress(email); err != nil || len(email) > 120 {
		return User{}, fmt.Errorf("%w: почта", ErrInvalidInput)
	}
	if n := len([]rune(name)); n < 1 || n > 60 {
		return User{}, fmt.Errorf("%w: имя", ErrInvalidInput)
	}
	if len(password) < 8 || len(password) > 72 {
		return User{}, fmt.Errorf("%w: пароль от 8 до 72 символов", ErrInvalidInput)
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return User{}, err
	}
	res, err := s.db.ExecContext(ctx,
		`INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)`, email, name, string(hash))
	if err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			return User{}, ErrEmailTaken
		}
		return User{}, err
	}
	id, _ := res.LastInsertId()
	return User{ID: id, Email: email, Name: name}, nil
}

func (s *Service) Login(ctx context.Context, email, password string) (User, error) {
	var (
		u    User
		hash string
	)
	err := s.db.QueryRowContext(ctx,
		`SELECT id, email, name, password_hash FROM users WHERE email = ?`,
		strings.TrimSpace(strings.ToLower(email))).Scan(&u.ID, &u.Email, &u.Name, &hash)
	if errors.Is(err, sql.ErrNoRows) {
		bcrypt.CompareHashAndPassword(s.dummy, []byte(password))
		return User{}, ErrBadLogin
	}
	if err != nil {
		return User{}, err
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) != nil {
		return User{}, ErrBadLogin
	}
	return u, nil
}

func (s *Service) UserByID(ctx context.Context, id int64) (User, error) {
	var u User
	err := s.db.QueryRowContext(ctx, `SELECT id, email, name FROM users WHERE id = ?`, id).
		Scan(&u.ID, &u.Email, &u.Name)
	if errors.Is(err, sql.ErrNoRows) {
		return u, ErrBadToken
	}
	return u, err
}

// Issue выдаёт токен вида base64(id.срок).base64(подпись)
func (s *Service) Issue(userID int64) string {
	payload := strconv.FormatInt(userID, 10) + "." + strconv.FormatInt(s.now().Add(tokenTTL).Unix(), 10)
	enc := base64.RawURLEncoding
	return enc.EncodeToString([]byte(payload)) + "." + enc.EncodeToString(s.sign(payload))
}

// Verify проверяет подпись и срок и возвращает id пользователя
func (s *Service) Verify(token string) (int64, error) {
	head, sig, ok := strings.Cut(token, ".")
	if !ok {
		return 0, ErrBadToken
	}
	enc := base64.RawURLEncoding
	payload, err := enc.DecodeString(head)
	if err != nil {
		return 0, ErrBadToken
	}
	got, err := enc.DecodeString(sig)
	if err != nil || !hmac.Equal(got, s.sign(string(payload))) {
		return 0, ErrBadToken
	}
	idPart, expPart, ok := strings.Cut(string(payload), ".")
	if !ok {
		return 0, ErrBadToken
	}
	id, err1 := strconv.ParseInt(idPart, 10, 64)
	exp, err2 := strconv.ParseInt(expPart, 10, 64)
	if err1 != nil || err2 != nil || s.now().Unix() > exp {
		return 0, ErrBadToken
	}
	return id, nil
}

func (s *Service) sign(payload string) []byte {
	m := hmac.New(sha256.New, s.secret)
	m.Write([]byte(payload))
	return m.Sum(nil)
}
