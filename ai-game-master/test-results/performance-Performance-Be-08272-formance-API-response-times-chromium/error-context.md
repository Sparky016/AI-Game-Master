# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - heading "AI Game Master" [level=1] [ref=e5]
  - main [ref=e6]:
    - generic [ref=e9]:
      - generic [ref=e10]:
        - heading "Welcome Back" [level=1] [ref=e11]
        - paragraph [ref=e12]: Sign in to continue your adventure
      - generic [ref=e13]:
        - generic [ref=e14]:
          - generic [ref=e15]: Email
          - textbox "Email" [ref=e16]
        - generic [ref=e17]:
          - generic [ref=e18]: Password
          - textbox "Password" [ref=e19]
        - button "Sign In" [ref=e20] [cursor=pointer]
      - paragraph [ref=e22]:
        - text: Don't have an account?
        - link "Sign up here" [ref=e23] [cursor=pointer]:
          - /url: /auth/register
```