Pod::Spec.new do |s|
  s.name           = 'LessIosScreenTime'
  s.version        = '0.1.0'
  s.summary        = 'Local Expo native module for iOS Screen Time and App Group sync in Less'
  s.description    = 'Bridges FamilyControls authorization, ManagedSettings shield toggle, and App Group theme/shortcut storage to React Native.'
  s.license        = 'MIT'
  s.author         = 'Less'
  s.homepage       = 'https://github.com/Samael369/less'
  s.platforms      = { :ios => '16.0' }
  s.source         = { :git => '' }
  s.source_files   = '**/*.{h,m,mm,swift}'
  s.swift_version  = '5.9'
  s.dependency     'ExpoModulesCore'
  s.weak_frameworks = 'FamilyControls', 'ManagedSettings'
end
