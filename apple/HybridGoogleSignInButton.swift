@preconcurrency import GoogleSignIn
import NitroModules
import UIKit

private final class GoogleSignInButtonContainer: UIView {
  let signInButton = GIDSignInButton()
  var onPress: () -> Void = {}

  var buttonStyle: GIDSignInButtonStyle = .standard {
    didSet {
      signInButton.style = buttonStyle
      invalidateIntrinsicContentSize()
    }
  }

  var contentAlignment: GoogleSignInButtonContentAlignment = .center {
    didSet {
      applyContentAlignment()
    }
  }

  private var horizontalConstraint: NSLayoutConstraint?

  override var intrinsicContentSize: CGSize {
    switch buttonStyle {
    case .wide:
      return CGSize(width: 312, height: 48)
    case .iconOnly:
      return CGSize(width: 48, height: 48)
    default:
      return CGSize(width: 230, height: 48)
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    signInButton.translatesAutoresizingMaskIntoConstraints = false
    signInButton.addTarget(self, action: #selector(handlePress), for: .touchUpInside)
    addSubview(signInButton)
    NSLayoutConstraint.activate([
      signInButton.centerYAnchor.constraint(equalTo: centerYAnchor),
      signInButton.widthAnchor.constraint(lessThanOrEqualTo: widthAnchor),
      signInButton.heightAnchor.constraint(lessThanOrEqualTo: heightAnchor),
      signInButton.heightAnchor.constraint(equalToConstant: 48),
    ])
    applyContentAlignment()
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  private func applyContentAlignment() {
    horizontalConstraint?.isActive = false
    let constraint: NSLayoutConstraint
    switch contentAlignment {
    case .leading:
      constraint = signInButton.leadingAnchor.constraint(equalTo: leadingAnchor)
    case .trailing:
      constraint = signInButton.trailingAnchor.constraint(equalTo: trailingAnchor)
    case .center:
      constraint = signInButton.centerXAnchor.constraint(equalTo: centerXAnchor)
    }
    horizontalConstraint = constraint
    constraint.isActive = true
  }

  @objc private func handlePress() {
    guard signInButton.isEnabled else { return }
    onPress()
  }
}

final class HybridGoogleSignInButton: HybridGoogleSignInButtonSpec {
  private let container = MainActor.assumeIsolated { GoogleSignInButtonContainer() }

  var view: UIView {
    container
  }

  override init() throws {
    try super.init()
    applyColorScheme()
    applySize()
    applyContentAlignment()
    applyDisabled()
  }

  var colorScheme: GoogleSignInButtonColorScheme = .light {
    didSet { applyColorScheme() }
  }

  var size: GoogleSignInButtonNativeSize = .standard {
    didSet { applySize() }
  }

  var contentAlignment: GoogleSignInButtonContentAlignment? = .center {
    didSet { applyContentAlignment() }
  }

  var disabled: Bool = false {
    didSet { applyDisabled() }
  }

  var onPress: any Callback<(), Void> = .native {} {
    didSet {
      let onPress = onPress
      MainActor.assumeIsolated { [container] in
        container.onPress = { try? onPress() }
      }
    }
  }

  private func applyColorScheme() {
    MainActor.assumeIsolated { [container, colorScheme] in
      switch colorScheme {
      case .dark:
        container.signInButton.colorScheme = .dark
      case .light:
        container.signInButton.colorScheme = .light
      }
    }
  }

  private func applySize() {
    MainActor.assumeIsolated { [container, size] in
      switch size {
      case .wide:
        container.buttonStyle = .wide
      case .icon:
        container.buttonStyle = .iconOnly
      case .standard:
        container.buttonStyle = .standard
      }
    }
  }

  private func applyContentAlignment() {
    MainActor.assumeIsolated { [container, contentAlignment] in
      container.contentAlignment = contentAlignment ?? .center
    }
  }

  private func applyDisabled() {
    MainActor.assumeIsolated { [container, disabled] in
      container.signInButton.isEnabled = !disabled
      container.isUserInteractionEnabled = !disabled
      container.signInButton.alpha = disabled ? 0.55 : 1
    }
  }
}
