package auth

import (
	"strings"
	"testing"
	"time"
)

func TestTokenRoundTrip(t *testing.T) {
	s := NewService(nil, []byte("секрет-для-теста-секрет-для-теста"))
	token := s.Issue(42)

	id, err := s.Verify(token)
	if err != nil || id != 42 {
		t.Fatalf("свой токен не прошёл: %d %v", id, err)
	}

	other := NewService(nil, []byte("совсем-другой-секрет-совсем-другой"))
	if _, err := other.Verify(token); err != ErrBadToken {
		t.Fatal("токен с чужой подписью прошёл")
	}

	head, sig, _ := strings.Cut(token, ".")
	if _, err := s.Verify(head + "x." + sig); err != ErrBadToken {
		t.Fatal("подделанный токен прошёл")
	}
	for _, junk := range []string{"", ".", "abc", "a.b.c"} {
		if _, err := s.Verify(junk); err != ErrBadToken {
			t.Fatalf("мусор %q прошёл", junk)
		}
	}
}

func TestTokenExpires(t *testing.T) {
	s := NewService(nil, []byte("секрет-для-теста-секрет-для-теста"))
	token := s.Issue(7)
	s.now = func() time.Time { return time.Now().Add(tokenTTL + time.Minute) }
	if _, err := s.Verify(token); err != ErrBadToken {
		t.Fatal("просроченный токен прошёл")
	}
}
