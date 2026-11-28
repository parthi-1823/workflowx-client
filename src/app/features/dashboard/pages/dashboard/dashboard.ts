import { Component, inject } from '@angular/core';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { Auth } from '../../../../core/auth/auth';
import { CommonModule } from '@angular/common';
import { ProjectSignalr } from '../../../../core/services/project-signalr';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {

  private readonly authSerive = inject(Auth);
  private readonly signalRService = inject(ProjectSignalr);

  async logout() : Promise<void>
  {
    try
    {
      await this.signalRService.disconnect();
    }
    catch(error)
    {
      console.error(
        '[Dashboard] SignalR disconnect failed:',
        error
      );
    }
    finally{
      this.authSerive.logout();
      this.authSerive.logoutOidc();
    }
  }
}
