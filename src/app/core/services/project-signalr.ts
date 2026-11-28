import { Injectable } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel
} from '@microsoft/signalr';
import { Subject } from 'rxjs';

import { Auth } from '../auth/auth';
import { environment } from '../../../environments/environment';

export interface TaskUpdatedEvent {
  taskId: string;
  projectId: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectSignalr {
  private connection?: HubConnection;
  private currentProjectId?: string;

  private readonly taskUpdatedSubject =
    new Subject<TaskUpdatedEvent>();

  readonly taskUpdated$ =
    this.taskUpdatedSubject.asObservable();

  constructor(
    private readonly authService: Auth
  ) {}

  private createConnection(): HubConnection {
    const hubUrl = `${environment.workFlowApiUrl}/hubs/projects`;

    console.log('[SignalR] Creating connection:', hubUrl);

    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => {
          const token = this.authService.getToken();

          console.log(
            '[SignalR] Requesting access token. Available:',
            !!token
          );

          if (!token) {
            throw new Error(
              'JWT token is missing. Please sign in again.'
            );
          }

          return token;
        }
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)
      .build();

    connection.on(
      'TaskUpdated',
      (event: TaskUpdatedEvent) => {
        console.log(
          '[SignalR] TaskUpdated event received:',
          event
        );

        this.taskUpdatedSubject.next(event);
      }
    );

    connection.onreconnecting(error => {
      console.warn(
        '[SignalR] Reconnecting...',
        error ?? 'No error details'
      );
    });

    connection.onreconnected(async connectionId => {
      console.log(
        '[SignalR] Reconnected. ConnectionId:',
        connectionId
      );

      const projectId = this.currentProjectId;

      if (!projectId) {
        console.warn(
          '[SignalR] Reconnected, but no project is selected.'
        );
        return;
      }

      try {
        await connection.invoke(
          'JoinProject',
          projectId
        );

        console.log(
          '[SignalR] Rejoined project group:',
          projectId
        );
      } catch (error) {
        console.error(
          '[SignalR] Failed to rejoin project group:',
          error
        );
      }
    });

    connection.onclose(error => {
      console.error(
        '[SignalR] Connection closed.',
        error ?? 'No error details'
      );
    });

    return connection;
  }

  async joinProject(projectId: string): Promise<void> {
    if (!projectId) {
      throw new Error(
        '[SignalR] Project ID is required.'
      );
    }

    if (this.currentProjectId === projectId &&
        this.connection?.state === HubConnectionState.Connected) {
      console.log(
        '[SignalR] Already connected to project:',
        projectId
      );
      return;
    }

    if (!this.connection) {
      this.connection = this.createConnection();
    }

    try {
      if (
        this.connection.state ===
        HubConnectionState.Disconnected
      ) {
        console.log('[SignalR] Starting connection...');

        await this.connection.start();

        console.log(
          '[SignalR] Connection established. State:',
          this.connection.state
        );
      }

      if (
        this.connection.state !==
        HubConnectionState.Connected
      ) {
        throw new Error(
          `[SignalR] Cannot join project while connection state is ${this.connection.state}.`
        );
      }

      if (this.currentProjectId) {
        console.log(
          '[SignalR] Leaving previous project:',
          this.currentProjectId
        );

        await this.connection.invoke(
          'LeaveProject',
          this.currentProjectId
        );
      }

      console.log(
        '[SignalR] Invoking JoinProject:',
        projectId
      );

      await this.connection.invoke(
        'JoinProject',
        projectId
      );

      this.currentProjectId = projectId;

      console.log(
        '[SignalR] Successfully joined project:',
        projectId
      );
    } catch (error) {
      console.error(
        '[SignalR] Connection or group join failed:',
        error
      );

      throw error;
    }
  }

  async leaveProject(): Promise<void> {
    const projectId = this.currentProjectId;

    if (!projectId) {
      return;
    }

    try {
      if (
        this.connection?.state ===
        HubConnectionState.Connected
      ) {
        await this.connection.invoke(
          'LeaveProject',
          projectId
        );

        console.log(
          '[SignalR] Left project:',
          projectId
        );
      }
    } catch (error) {
      console.error(
        '[SignalR] Failed to leave project:',
        error
      );

      throw error;
    } finally {
      this.currentProjectId = undefined;
    }
  }

  async disconnect(): Promise<void> {
    await this.leaveProject();

    if (this.connection) {
      await this.connection.stop();
      this.connection = undefined;

      console.log('[SignalR] Connection stopped.');
    }
  }
}
